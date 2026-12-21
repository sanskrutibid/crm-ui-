import { Component, HostListener, OnInit, inject } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { PropertiesService } from '../properties.service';
import { AuthService } from '../../auth/auth.service';
import { environment } from '../../../../environments/environment';
import { formatAreaWithHectare } from '../../../services/area-converter.util';

interface Row { label: string; value: string; }
interface Section { title: string; icon: string; rows: Row[]; chips?: string[]; }

// ---- [NEW] Share selection model ----
// Every thing shown on the "view more details" page becomes one selectable item.
interface ShareItem {
  key: string;
  kind: 'row' | 'chip' | 'photo' | 'video' | 'videoLink' | 'doc' | 'owner';
  label: string;
  value?: string;     // row value / owner value / link
  thumb?: string;     // photo thumbnail
  url?: string;       // photo / video / document url
  sub?: string;       // small grey text (document type etc.)
}
interface ShareGroup {
  id: string;
  title: string;
  icon: string;
  kind: 'details' | 'chips' | 'photos' | 'videos' | 'docs' | 'owner';
  items: ShareItem[];
  expanded: boolean;
}

@Component({
  selector: 'app-property-details',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './property-details.html',
  styleUrl: './property-details.css',
})
export class PropertyDetails implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private location = inject(Location);
  private sanitizer = inject(DomSanitizer);
  private propertiesService = inject(PropertiesService);
  private authService = inject(AuthService);

  loading = true;
  error = '';
  p: any = null;
  sections: Section[] = [];
  photos: string[] = [];
  videos: { url: string; name: string }[] = [];
  docs: { name: string; type: string; url: string }[] = [];
  activePhoto = 0;
  lightbox = false;
  mapUrl: SafeResourceUrl | null = null;
  agents: any[] = [];
  sharing = false;

  // [NEW] Share panel (dropdown with checkboxes)
  shareOpen = false;
  shareGroups: ShareGroup[] = [];
  private shareSel: Record<string, boolean> = {};
  shareNote = '';

  ngOnInit(): void {
    this.authService.getAgents().subscribe({
      next: (r: any) => { this.agents = r.data || r || []; if (this.p) this.build(); },
      error: () => {}
    });
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this.error = 'Property ID missing.'; this.loading = false; return; }
    this.propertiesService.getPropertyById(id).subscribe({
      next: (res: any) => {
        this.p = res?.data || res;
        this.build();
        this.loading = false;
        // [NEW] coming from the Share button of a list page -> open the share dropdown directly
        if (this.route.snapshot.queryParamMap.get('share')) {
          setTimeout(() => { this.buildShareGroups(); this.shareOpen = true; });
        }
      },
      error: () => { this.error = 'Property details load nahi ho payi.'; this.loading = false; }
    });
  }

  goBack(): void {
    if (window.history.length > 1) this.location.back();
    else this.router.navigate(['/all-properties']);
  }

  // ---------- helpers ----------
  private has(v: any): boolean {
    if (v === undefined || v === null || v === '') return false;
    if (Array.isArray(v)) return v.length > 0;
    return true;
  }
  private fmt(v: any): string {
    if (Array.isArray(v)) return v.map(x => (typeof x === 'object' ? (x.name || '') : x)).filter(Boolean).join(', ');
    if (typeof v === 'boolean') return v ? 'Yes' : 'No';
    return String(v);
  }
  private money(v: any): string {
    const n = Number(v);
    return isNaN(n) ? String(v) : '₹ ' + n.toLocaleString('en-IN');
  }
  private withUnit(v: any, unit?: string): string {
    return this.has(v) ? formatAreaWithHectare(v, unit) : '';
  }
  private rows(defs: Array<[string, any]>): Row[] {
    return defs
      .filter(([, v]) => this.has(v) && v !== false)
      .map(([label, v]) => ({ label, value: this.fmt(v) }));
  }
  private yesNo(defs: Array<[string, any]>): Row[] {
    return defs.filter(([, v]) => v !== undefined && v !== null).map(([label, v]) => ({ label, value: v ? 'Yes' : 'No' }));
  }

  get ownerName(): string {
    const o = this.p?.ownerLandlord;
    if (!o) return '';
    if (typeof o === 'string') return o;
    return `${o.salutation ? o.salutation + ' ' : ''}${o.firstName || ''} ${o.lastName || ''}`.trim();
  }
  get ownerPhone(): string { return this.p?.ownerLandlord?.mobile || ''; }
  get ownerEmail(): string { return this.p?.ownerLandlord?.email || ''; }

  get assigneeName(): string {
    const a = this.p?.assignee;
    if (!a) return '';
    if (typeof a === 'object') return `${a.firstName || ''} ${a.lastName || ''}`.trim();
    const found = this.agents.find(x => (x._id || x.id) === a);
    return found ? `${found.firstName || ''} ${found.lastName || ''}`.trim() : '';
  }

  get title(): string {
    const p = this.p || {};
    let rawName = (p.name || p.buildingTowerProject || p.projectBuilding || '').trim();
    if (!rawName && p.title && p.title !== 'Unnamed Property') {
      rawName = p.title.replace(/\s*\([^)]*\)\s*$/, '').trim();
    }
    const hasName = !!rawName && rawName.toLowerCase() !== 'unnamed property';

    const catParts = [p.category, p.propertyType]
      .filter((v: any) => v && typeof v === 'string' && v.trim().length > 0)
      .map((v: string) => v.trim());
    const uniqueCatParts = Array.from(new Set(catParts));
    const catType = uniqueCatParts.join(' - ');

    if (hasName && catType) {
      if (rawName.toLowerCase().includes(catType.toLowerCase())) {
        return rawName;
      }
      return `${rawName} (${catType})`;
    } else if (hasName) {
      return rawName;
    } else if (catType) {
      return catType;
    }
    return [p.bedroom, p.propertyType].filter(Boolean).join(' ') || 'Property';
  }
  get subtitle(): string {
    const p = this.p || {};
    return [p.buildingTowerProject, p.locality, p.city].filter(Boolean).join(', ');
  }
  get headlinePrice(): string {
    const p = this.p || {};
    const v = p.expectedPrice ?? p.price;
    return this.has(v) ? this.money(v) : '';
  }

  // ---------- build all sections ----------
  private build(): void {
    const p = this.p;
    if (!p) return;

    const localities = Array.isArray(p.localities) && p.localities.length ? p.localities.join(', ') : p.locality;

    this.sections = [
      { title: 'Basic Information', icon: 'fa-circle-info', rows: this.rows([
        ['Request Date', p.requestDate ? String(p.requestDate).split('T')[0] : ''],
        ['For', p.forType || p.fo], ['Category', p.category], ['Property Type', p.propertyType],
        ['Transaction', p.transaction], ['Ownership', p.ownership], ['Bedroom', p.bedroom],
        ['Furnishing', p.furnishing], ['Channel', p.channel], ['Status', p.status],
        ['Suitable For', p.suitableFor], ['Unique Features', p.uniqueFeature],
        ['Description', p.description], ['Remark', p.remark], ['Internal Note', p.internalNote],
        ['Documents Verified', p.verifiedDocuments ? true : ''], ['Visit Completed', p.completedVisit ? true : ''],
      ]) },
      { title: 'Location', icon: 'fa-location-dot', rows: this.rows([
        ['Address', p.address], ['Flat / Unit No.', p.flatOfficeUnitNo], ['Building / Project', p.buildingTowerProject],
        ['Developer', p.projectDeveloperName], ['Street', p.street], ['Landmark', p.landmark],
        ['Locality', localities], ['City', p.city], ['Pin Code', p.pincode || p.pinCode],
        ['State', p.state], ['District', p.district], ['Taluka / Tehsil', p.taluka], ['Village', p.village], ['Khasra No.', p.khasraNumber],
        ['Survey Number', p.surveyNumber], ['Survey Name', p.surveyName],
        ['Latitude / Longitude', (p.latitude && p.longitude) ? `${p.latitude}, ${p.longitude}` : ''],
      ]) },
      { title: 'Area', icon: 'fa-ruler-combined', rows: this.rows([
        ['Area', this.withUnit(p.area ?? p.sqft, p.areaUnit)],
        ['Built-Up Area', this.withUnit(p.builtUpArea, p.builtUpAreaUnit)],
        ['Carpet Area', this.withUnit(p.carpetArea, p.carpetAreaUnit)],
        ['Terrace Area', this.withUnit(p.terraceArea, p.terraceAreaUnit)],
        ['Plot Area', this.withUnit(p.plotArea, p.plotAreaUnit)],
        ['Area Range', this.withUnit(p.areaRange, p.areaRangeUnit)],
        ['Plot Dimension', (p.plotLength && p.plotWidth) ? `${p.plotLength} x ${p.plotWidth} ${p.plotDimensionUnit || ''}` : ''],
        ['Property Dimension', (p.propertyWidth && p.propertyDepth) ? `${p.propertyWidth} x ${p.propertyDepth}${p.propertyHeight ? ' x ' + p.propertyHeight : ''} ${p.propertyDimensionUnit || ''}` : ''],
      ]) },
      { title: 'Pricing', icon: 'fa-indian-rupee-sign', rows: [
        ...this.rows([
          ['Expected Price', this.has(p.expectedPrice ?? p.price) ? this.money(p.expectedPrice ?? p.price) : ''],
          ['Rate', this.has(p.rate) ? this.money(p.rate) : ''],
          ['Negotiable Amount', this.has(p.negotiableAmount) ? this.money(p.negotiableAmount) : ''],
          ['Maintenance', p.maintenanceType],
          ['Maintenance Charges', this.has(p.maintenanceCharges) ? this.money(p.maintenanceCharges) : ''],
          ['Security Deposit', this.has(p.securityDeposit) ? this.money(p.securityDeposit) : ''],
          ['Deposit Months', p.securityDepositMonths], ['JV Ratio', p.jvRatio],
        ]),
        ...this.yesNo([['Negotiable', p.isNegotiable], ['Deposit Negotiable', p.depositNegotiable],
          ['Refundable Deposit', p.depositRefundable], ['Paid By Licensor', p.paidByLicensor]]),
      ] },
      ...(p.isPreLeaseEnabled ? [{ title: 'Pre Lease / Pre Rented', icon: 'fa-file-contract', rows: this.rows([
        ['Lock-in (Years)', p.lockInPeriod], ['Lease (Months)', p.leasePeriod],
        ['Lease Charges', p.leaseHoldCharges], ['Rent Free (Days)', p.rentFreePeriod],
        ['Commission', p.commissionPayable], ['Rent Per Month', this.has(p.rentPerMonth) ? this.money(p.rentPerMonth) : ''],
        ['Rent Start Date', p.rentStartDate], ['Escalation (%)', p.rentEscalationPercentage],
        ['MSEB KVA', p.mseb], ['ROI (%)', p.roi], ['Property Tax', p.propertyTax],
      ]) }] : []),
      { title: 'Rooms & Structure', icon: 'fa-building', rows: this.rows([
        ['Master Bedroom', p.masterBedroom], ['Guest Room', p.guestRoom], ['Child Room', p.childRoom],
        ['Common Bath', p.bathroomCommon], ['Ensuite Bath', p.bathroomAttach], ['Other Room', p.otherRoom],
        ['Total Floors', p.totalFloor], ['Property On Floor', p.propertyOnFloor], ['Flooring', p.flooring],
        ['Floor to Ceiling Height', p.floorToCeilingHeight],
        ['Floor to Beam Bottom Height', p.floorToBeamBottomHeight],
        ['No. of Parking', p.noOfParking], ['No. of Lifts', p.noOfLift], ['Facing', p.facing],
        ['Age of Property', p.ageOfProperty], ['Possession', p.constructionStatus || p.availabilityPossession],
        ['Suitable Tenants', p.suitableTenants],
      ]) },
      { title: 'Commercial Workspace', icon: 'fa-briefcase', rows: this.rows([
        ['Workstations', p.workStation], ['Cabins', p.cabins], ['Conference Rooms', p.conferenceRoom],
        ['Reception', p.reception ? true : ''], ['Power Backup (KVA)', p.powerKva], ['DG Backup', p.hasDgBackup ? true : ''],
      ]) },
      { title: 'Industrial / Warehouse', icon: 'fa-industry', rows: this.rows([
        ['Pollution Zone', p.pollutionZone], ['Racking / EOT Capacity', p.tacklingCapacityEot],
        ['Floor Strength', p.floorStrength], ['STP/ETP Capacity', p.stpEtpCapacity],
        ['Loading Bays', p.loadingBays],
        ['Canopy (L x W)', (p.canopyLength || p.canopyWidth) ? `${p.canopyLength || '-'} x ${p.canopyWidth || '-'}` : ''],
        ['Fire NOC', p.freeNoc ? true : ''], ['Approval Plan', p.additionalFiles ? true : ''],
        ['Dock Levellers', p.dockLevellers ? true : ''],
      ]) },
      ...( (p.category === 'Agricultural' || p.irrigation) ? [{
        title: 'Agricultural & Irrigation',
        icon: 'fa-wheat-awn',
        rows: this.rows([
          ['Irrigation', p.irrigation],
          ['Irrigation Type', (p.irrigation === 'Irrigation' || !p.irrigation) ? p.irrigationType : ''],
        ])
      }] : [] ),
      { title: 'Amenities & Advertisement', icon: 'fa-star', rows: [],
        chips: [...(Array.isArray(p.amenities) ? p.amenities : []),
          ...(p.advertised ? String(p.advertised).split(',').map((s: string) => s.trim()).filter(Boolean) : [])] },
      { title: 'Keywords', icon: 'fa-tags', rows: [],
        chips: [...(p.websiteKeyword ? String(p.websiteKeyword).split(',') : []),
          ...(p.keyword ? String(p.keyword).split(',') : []),
          ...(Array.isArray(p.keywords) ? p.keywords : [])].map((s: string) => s.trim()).filter(Boolean) },
      { title: 'Management & Publish', icon: 'fa-user-tie', rows: [
        ...this.rows([
          ['Owner / Landlord', this.ownerName], ['Assignee', this.assigneeName], ['Source', p.source],
          ['Branch', typeof p.branch === 'object' ? '' : p.branch], ['Visibility', p.privacy],
          ['Refer By', p.referBy], ['Key Holder', p.keyHolder], ['Folder', p.folder],
          ['Site Manager', [p.siteManager, p.siteManagerContact].filter(Boolean).join(' - ')],
          ['Sourcing Manager', [p.sourcingManager, p.sourcingManagerContact].filter(Boolean).join(' - ')],
          ['Closing Manager', [p.closingManager, p.closingManagerContact].filter(Boolean).join(' - ')],
          ['Featured', p.featured ? true : ''], ['Protected', p.protected ? true : ''],
          ['Created', p.createdAt ? new Date(p.createdAt).toLocaleString('en-IN') : ''],
          ['Last Updated', p.updatedAt ? new Date(p.updatedAt).toLocaleString('en-IN') : ''],
        ]),
      ] },
    ].filter(s => s.rows.length > 0 || (s.chips && s.chips.length > 0));

    this.buildMedia();
    this.buildDocs();

    if (p.latitude && p.longitude) {
      const url = `https://maps.google.com/maps?q=${p.latitude},${p.longitude}&z=15&output=embed`;
      this.mapUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
    }
  }

  private buildMedia(): void {
    const p = this.p;
    const seen = new Set<string>();
    const collect = (src: any): any[] => {
      if (!src) return [];
      if (Array.isArray(src)) return src;
      if (typeof src === 'string') {
        const t = src.trim();
        if (t.startsWith('[')) { try { return JSON.parse(t); } catch { /* ignore */ } }
        return t.split(',').map(s => s.trim()).filter(Boolean);
      }
      return [src];
    };

    this.photos = [];
    [...collect(p.images), ...(this.photos.length ? [] : collect(p.photos))].forEach(i => {
      const u = this.mediaUrl(i);
      if (u && !seen.has(u)) { seen.add(u); this.photos.push(u); }
    });
    // cover photo first
    const coverIdx = collect(p.images).findIndex((i: any) => i && typeof i === 'object' && i.isCover);
    if (coverIdx > 0 && this.photos[coverIdx]) {
      const [c] = this.photos.splice(coverIdx, 1);
      this.photos.unshift(c);
    }

    this.videos = [];
    const vseen = new Set<string>();
    collect(p.videos).forEach((v: any) => {
      const u = this.mediaUrl(v);
      if (u && !vseen.has(u)) { vseen.add(u); this.videos.push({ url: u, name: (typeof v === 'object' && v.name) || 'Video' }); }
    });
  }

  private buildDocs(): void {
    const p = this.p;
    const list: { name: string; type: string; url: string }[] = [];
    const seen = new Set<string>();
    const add = (name: string, type: string, url: string) => {
      if (!url || seen.has(url)) return;
      seen.add(url);
      list.push({ name, type, url });
    };

    const single: Array<[string, string]> = [
      ['completionCertificateDoc', 'Completion Certificate'], ['occupationCertificateDoc', 'Occupation Certificate'],
      ['nocCertificateDoc', 'NOC Certificate'], ['fireCertificateDoc', 'Fire Safety Certificate'],
    ];
    single.forEach(([key, label]) => {
      if (p[key]) add(label, 'Certificate', this.mediaUrl(p[key]));
    });

    [...(p.legalDocuments || []), ...(p.documents || [])].forEach((d: any) => {
      if (!d) return;
      add(d.name || 'Document', d.type || 'Legal Document', this.mediaUrl(d));
    });

    // Documents that were only kept in this browser (e.g. an earlier failed save) are shown too
    const id = p.id || p._id;
    if (id) {
      try {
        const raw = localStorage.getItem(`property_legal_docs_${id}`);
        if (raw) {
          const local = JSON.parse(raw);
          (Array.isArray(local?.legalDocuments) ? local.legalDocuments : []).forEach((d: any) => {
            if (!d) return;
            add(d.name || 'Document', d.type || 'Legal Document', this.mediaUrl(d));
          });
        }
      } catch { /* ignore */ }
    }

    this.docs = list;
  }

  mediaUrl(item: any): string {
    if (!item) return '';
    const raw = typeof item === 'string' ? item : (item.url || item.data || item.src || item.path || item.link || '');
    if (!raw) return '';
    if (/^(data:|https?:|blob:)/.test(raw)) return raw;
    // apiUrl can be relative ('/api/v1' on the live server) -> then use the site origin so links are full https URLs
    const stripped = (environment.apiUrl || '').replace(/\/api\/v1\/?$/, '').replace(/\/+$/, '');
    const host = /^https?:\/\//i.test(stripped) ? stripped : (stripped || window.location.origin);
    return `${host}${raw.startsWith('/') ? raw : '/' + raw}`;
  }

  isEmbedVideo(url: string): boolean { return /youtube|youtu\.be|vimeo/i.test(url); }
  safeVideo(url: string): SafeResourceUrl {
    let u = url;
    const yt = url.match(/(?:v=|youtu\.be\/)([\w-]{6,})/);
    if (yt) u = `https://www.youtube.com/embed/${yt[1]}`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(u);
  }
  safeDoc(url: string): SafeResourceUrl { return this.sanitizer.bypassSecurityTrustResourceUrl(url); }

  openLightbox(i: number): void { this.activePhoto = i; this.lightbox = true; }
  next(e?: Event): void { e?.stopPropagation(); this.activePhoto = (this.activePhoto + 1) % this.photos.length; }
  prev(e?: Event): void { e?.stopPropagation(); this.activePhoto = (this.activePhoto - 1 + this.photos.length) % this.photos.length; }

  edit(): void { this.router.navigate(['/edit-property', this.p?.id || this.p?._id]); }

  // =====================================================================
  // [NEW] SHARE WITH SELECTION
  // 1. Tap "Share"  -> a dropdown opens with everything that is on this page
  //    (details, photos, videos, documents) as checkboxes.
  // 2. Tick only what you want to send.
  // 3. Choose WhatsApp / Email / Other apps -> ONLY the ticked items are shared.
  // =====================================================================
  private readonly NON_BHK_TYPES = [
    'commercial', 'office', 'shop', 'showroom', 'retail', 'warehouse', 'godown',
    'industrial', 'factory', 'shed', 'land', 'plot', 'agricultural', 'coworking', 'co-working'
  ];

  private supportsBhk(): boolean {
    const p = this.p || {};
    const type = [p.propertyType, p.category, p.subType].filter(Boolean).join(' ').toLowerCase();
    if (!type) return true;
    return !this.NON_BHK_TYPES.some(k => type.includes(k));
  }

  private isPublicLink(u: string): boolean {
    return /^https?:\/\//i.test(u) && !/localhost|127\.0\.0\.1/i.test(u);
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.shareOpen = false;
  }

  toggleSharePanel(event: Event): void {
    event.stopPropagation();
    if (!this.shareOpen) this.buildShareGroups();
    this.shareOpen = !this.shareOpen;
  }

  closeSharePanel(): void { this.shareOpen = false; }

  /** Builds the checkbox list from exactly what the details page shows. */
  private buildShareGroups(): void {
    const groups: ShareGroup[] = [];
    const showBhk = this.supportsBhk();

    // 1) every detail section (rows + chips)
    this.sections.forEach((sec, si) => {
      if (sec.rows.length) {
        const items: ShareItem[] = sec.rows
          .filter(r => showBhk || r.label !== 'Bedroom')
          .map((r, ri) => ({ key: `s${si}r${ri}`, kind: 'row' as const, label: r.label, value: r.value }));
        if (items.length) {
          groups.push({ id: `s${si}`, title: sec.title, icon: sec.icon, kind: 'details', items, expanded: false });
        }
      }
      if (sec.chips && sec.chips.length) {
        groups.push({
          id: `s${si}c`, title: sec.title, icon: sec.icon, kind: 'chips', expanded: false,
          items: sec.chips.map((c, ci) => ({ key: `s${si}c${ci}`, kind: 'chip' as const, label: c }))
        });
      }
    });

    // 2) photos
    if (this.photos.length) {
      groups.push({
        id: 'photos', title: 'Photos', icon: 'fa-images', kind: 'photos', expanded: true,
        items: this.photos.map((u, i) => ({ key: `ph${i}`, kind: 'photo' as const, label: `Photo ${i + 1}`, thumb: u, url: u }))
      });
    }

    // 3) videos (uploaded files + video links)
    const vItems: ShareItem[] = [];
    this.videos.forEach((v, i) => vItems.push({ key: `v${i}`, kind: 'video', label: v.name || `Video ${i + 1}`, url: v.url, sub: 'Uploaded video' }));
    [this.p?.videoUrl, this.p?.virtualVideoUrl].forEach((u: any, i: number) => {
      if (u) vItems.push({ key: `vl${i}`, kind: 'videoLink', label: i === 0 ? 'Video link' : 'Virtual tour link', url: this.mediaUrl(u), sub: 'Link' });
    });
    if (vItems.length) {
      groups.push({ id: 'videos', title: 'Videos', icon: 'fa-film', kind: 'videos', expanded: true, items: vItems });
    }

    // 4) documents
    const docs = this.docs.filter(d => d.type !== 'KML File');
    if (docs.length) {
      groups.push({
        id: 'docs', title: 'Certificates & legal documents', icon: 'fa-folder-open', kind: 'docs', expanded: true,
        items: docs.map((d, i) => ({ key: `d${i}`, kind: 'doc' as const, label: d.name, url: d.url, sub: d.type }))
      });
    }

    // 5) owner (private - never ticked by default)
    if (this.ownerName) {
      const oi: ShareItem[] = [{ key: 'o0', kind: 'owner', label: 'Owner / Landlord', value: this.ownerName }];
      if (this.ownerPhone) oi.push({ key: 'o1', kind: 'owner', label: 'Phone', value: this.ownerPhone });
      if (this.ownerEmail) oi.push({ key: 'o2', kind: 'owner', label: 'Email', value: this.ownerEmail });
      groups.push({ id: 'owner', title: 'Owner contact (private)', icon: 'fa-user', kind: 'owner', items: oi, expanded: false });
    }

    this.shareGroups = groups;
    this.shareSel = {};          // nothing is ticked at the start
    this.shareNote = '';
  }

  // ---------- checkbox helpers ----------
  isSel(key: string): boolean { return !!this.shareSel[key]; }
  toggleItem(key: string): void { this.shareSel[key] = !this.shareSel[key]; }

  groupState(g: ShareGroup): 'all' | 'some' | 'none' {
    const n = g.items.filter(i => this.shareSel[i.key]).length;
    return n === 0 ? 'none' : (n === g.items.length ? 'all' : 'some');
  }
  groupCount(g: ShareGroup): number { return g.items.filter(i => this.shareSel[i.key]).length; }
  toggleGroup(g: ShareGroup): void {
    const turnOn = this.groupState(g) !== 'all';
    g.items.forEach(i => (this.shareSel[i.key] = turnOn));
  }
  toggleExpand(g: ShareGroup, event: Event): void { event.stopPropagation(); g.expanded = !g.expanded; }

  get selectedCount(): number {
    return this.shareGroups.reduce((n, g) => n + this.groupCount(g), 0);
  }
  selectAll(): void {
    this.shareGroups.filter(g => g.kind !== 'owner').forEach(g => g.items.forEach(i => (this.shareSel[i.key] = true)));
  }
  clearAll(): void { this.shareSel = {}; }

  private selected(g: ShareGroup): ShareItem[] { return g.items.filter(i => this.shareSel[i.key]); }

  // ---------- build the message from ONLY the ticked items ----------
  private buildSelectedText(includeLinks: boolean): string {
    const L: string[] = [];
    L.push(`🏠 *${this.title.toUpperCase()}*`);

    for (const g of this.shareGroups) {
      const items = this.selected(g);
      if (!items.length) continue;

      if (g.kind === 'details' || g.kind === 'owner') {
        L.push('');
        L.push(`*${g.title}*`);
        items.forEach(i => L.push(`• ${i.label}: ${i.value}`));
      } else if (g.kind === 'chips') {
        L.push('');
        L.push(`*${g.title}:* ${items.map(i => i.label).join(', ')}`);
      } else if (g.kind === 'photos') {
        if (includeLinks) {
          const links = items.filter(i => i.url && this.isPublicLink(i.url));
          if (links.length) {
            L.push('');
            L.push('📸 *Photos:*');
            links.forEach((i, n) => L.push(`• Photo ${n + 1}: ${i.url}`));
          }
        }
      } else if (g.kind === 'videos') {
        const links = items.filter(i => i.url && this.isPublicLink(i.url));
        if (links.length) {
          L.push('');
          L.push('🎥 *Videos:*');
          links.forEach(i => L.push(`• ${i.label}: ${i.url}`));
        }
      } else if (g.kind === 'docs') {
        L.push('');
        L.push('📎 *Documents:*');
        items.forEach(i => L.push(i.url && this.isPublicLink(i.url) ? `• ${i.label}: ${i.url}` : `• ${i.label}`));
      }
    }
    return L.join('\n');
  }

  private async urlToFile(url: string, name: string, fallbackExt: string): Promise<File | null> {
    try {
      if (!url || /youtube|youtu\.be|vimeo/i.test(url)) return null;
      const res = await fetch(url);
      if (!res.ok) return null;
      const blob = await res.blob();
      if (!blob || blob.size === 0 || blob.size > 40 * 1024 * 1024) return null;

      let mime = blob.type;
      if (!mime || mime === 'application/octet-stream') {
        mime = fallbackExt === 'pdf' ? 'application/pdf'
          : fallbackExt === 'mp4' ? 'video/mp4' : 'image/jpeg';
      }
      let ext = fallbackExt;
      if (mime.includes('pdf')) ext = 'pdf';
      else if (mime.includes('png')) ext = 'png';
      else if (mime.includes('webp')) ext = 'webp';
      else if (mime.includes('gif')) ext = 'gif';
      else if (mime.includes('jpeg') || mime.includes('jpg')) ext = 'jpg';
      else if (mime.includes('mp4')) ext = 'mp4';
      else if (mime.includes('webm')) ext = 'webm';
      else if (mime.includes('wordprocessingml')) ext = 'docx';
      else if (mime.includes('msword')) ext = 'doc';

      const clean = (name || 'file').replace(/\.[a-zA-Z0-9]+$/, '').replace(/[\\/:*?"<>|]/g, '_');
      return new File([blob], `${clean}.${ext}`, { type: mime });
    } catch {
      return null;
    }
  }

  /** Downloads ONLY the ticked photos / videos / documents as real files (for mobile share sheet). */
  private async collectSelectedFiles(): Promise<File[]> {
    const jobs: Promise<File | null>[] = [];
    for (const g of this.shareGroups) {
      const items = this.selected(g);
      if (g.kind === 'photos') items.forEach((i, n) => jobs.push(this.urlToFile(i.url || '', `photo_${n + 1}`, 'jpg')));
      if (g.kind === 'videos') items.filter(i => i.kind === 'video').forEach((i, n) => jobs.push(this.urlToFile(i.url || '', i.label || `video_${n + 1}`, 'mp4')));
      if (g.kind === 'docs') items.forEach(i => jobs.push(this.urlToFile(i.url || '', i.label, 'pdf')));
    }
    const files = (await Promise.all(jobs)).filter((f): f is File => !!f);
    return files.slice(0, 30);   // WhatsApp accepts up to 30 files at a time
  }

  private hasSelectedMedia(): boolean {
    return this.shareGroups.some(g => ['photos', 'videos', 'docs'].includes(g.kind) && this.selected(g).length > 0);
  }

  private guardSelection(): boolean {
    if (!this.selectedCount) {
      this.shareNote = 'Please tick at least one item to share.';
      return false;
    }
    this.shareNote = '';
    return true;
  }

  // ---------- Share targets ----------

  /** WhatsApp: mobile -> share sheet with the ticked files; desktop -> WhatsApp web message with links. */
  async shareWhatsApp(): Promise<void> {
    if (!this.guardSelection() || this.sharing) return;
    this.sharing = true;
    try {
      const title = this.title;
      if (this.hasSelectedMedia() && navigator.share && navigator.canShare) {
        const files = await this.collectSelectedFiles();
        const text = this.buildSelectedText(false);
        if (files.length && navigator.canShare({ files, text })) {
          try {
            await navigator.share({ title, text, files });
            this.shareOpen = false;
            return;
          } catch (e: any) {
            if (e && e.name === 'AbortError') return;
            console.warn('Native share failed, falling back to WhatsApp link:', e);
          }
        }
      }
      const fallback = this.buildSelectedText(true);
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(fallback)}`, '_blank');
      this.shareOpen = false;
    } finally {
      this.sharing = false;
    }
  }

  /** Email (opens the default mail app with the ticked details + links). */
  shareEmail(): void {
    if (!this.guardSelection()) return;
    const body = this.buildSelectedText(true).replace(/\*/g, '');
    const subject = this.title;
    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    this.shareOpen = false;
  }

  /** Any other app (Telegram, Gmail app, Drive, Bluetooth ...) through the device share sheet. */
  async shareOther(): Promise<void> {
    if (!this.guardSelection() || this.sharing) return;
    this.sharing = true;
    try {
      const title = this.title;
      if (navigator.share) {
        const files = this.hasSelectedMedia() ? await this.collectSelectedFiles() : [];
        const text = this.buildSelectedText(files.length === 0);
        try {
          if (files.length && navigator.canShare && navigator.canShare({ files, text })) {
            await navigator.share({ title, text, files });
          } else {
            await navigator.share({ title, text });
          }
          this.shareOpen = false;
          return;
        } catch (e: any) {
          if (e && e.name === 'AbortError') return;
          console.warn('Native share failed:', e);
        }
      }
      await this.copyText();
    } finally {
      this.sharing = false;
    }
  }

  /** Copies the ticked details (with links) to the clipboard. */
  async copyText(): Promise<void> {
    if (!this.guardSelection()) return;
    const text = this.buildSelectedText(true);
    try {
      await navigator.clipboard.writeText(text);
      this.shareNote = 'Copied! You can paste it anywhere.';
    } catch {
      this.shareNote = 'Could not copy automatically on this browser.';
    }
  }
}