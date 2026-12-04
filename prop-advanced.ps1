$utf8 = New-Object Text.UTF8Encoding($false)

# ---------- route auto-detect ----------
$routes = [IO.File]::ReadAllText((Resolve-Path ".\src\app\app.routes.ts"))
$m = [regex]::Match($routes, "path:\s*'([^']+)',\s*component:\s*AllProperty\b")
if (-not $m.Success) { Write-Host "STOP: AllProperty ka route app.routes.ts mai nahi mila"; return }
$propRoute = '/' + $m.Groups[1].Value
Write-Host "Property route: $propRoute"

$as = ".\src\app\pages\shared\advanced-search"
$ts = "$as\advanced-search.ts"
$hm = "$as\advanced-search.html"
$c = [IO.File]::ReadAllText((Resolve-Path $ts))
if ($c -match 'propSearch') { Write-Host "SKIP advanced-search : propSearch pehle se hai"; return }

$r1 = [regex]"taskError = '';"
$r2 = [regex]"this\.searchType = params\['type'\];"
$r3 = [regex]"(this\.router\.navigate\(\['/all-tasks'\]\);\s*return;\s*\})"
$r4 = [regex]"\r?\n\}\s*$"
foreach ($r in $r1,$r2,$r3,$r4) { if (-not $r.IsMatch($c)) { Write-Host "STOP : pattern nahi mila -> $($r.ToString())"; return } }

foreach ($f in $ts,$hm) { Copy-Item $f "$f.bak7" -Force }

# ---------- 1. advanced-search.ts ----------
$c = $r1.Replace($c, "taskError = '';`r`n  propSearch: any = { search: '', status: '', propertyType: '', city: '', location: '', createDateFrom: '', createDateTo: '' };`r`n  propError = '';", 1)
$c = $r2.Replace($c, "this.searchType = params['type'];`r`n      if (this.searchType === 'properties') {`r`n        for (const k of Object.keys(this.propSearch)) { this.propSearch[k] = params[k] || ''; }`r`n      }", 1)
$c = $r3.Replace($c, "`$1`r`n    if (this.searchType === 'properties') {`r`n      this.router.navigate(['__ROUTE__']);`r`n      return;`r`n    }", 1)

$fn = @'

  clearPropSearch() {
    for (const k of Object.keys(this.propSearch)) { this.propSearch[k] = ''; }
    this.propError = '';
  }

  onPropSearch() {
    this.propError = '';
    const p = this.propSearch;
    if (p.createDateFrom && p.createDateTo && p.createDateFrom > p.createDateTo) {
      this.propError = 'From Date cannot be later than To Date.';
      return;
    }
    const queryParams: any = {};
    for (const k of Object.keys(p)) {
      const v = typeof p[k] === 'string' ? p[k].trim() : p[k];
      if (v) { queryParams[k] = v; }
    }
    queryParams.adv = '1';
    this.router.navigate(['__ROUTE__'], { queryParams });
  }
}
'@
$c = $r4.Replace($c, $fn, 1).Replace('__ROUTE__', $propRoute)
[IO.File]::WriteAllText((Resolve-Path $ts), $c, $utf8)

# ---------- 2. advanced-search.html ----------
$block = @'


<div *ngIf="searchType === 'properties'" class="search-container">
  <div class="search-header">
    <h3 class="left-heading">Property Advanced Search</h3>
    <button type="button" class="btn-back-right" (click)="hideAdvancedSearch()">
      <i class="fas fa-arrow-left"></i> Back
    </button>
  </div>

  <div class="search-grid">
    <div class="filter-group">
      <label>Search</label>
      <input type="text" [(ngModel)]="propSearch.search" name="propSearchText" (keyup.enter)="onPropSearch()" placeholder="Title, owner, location...">
    </div>

    <div class="filter-group">
      <label>Status</label>
      <input type="text" [(ngModel)]="propSearch.status" name="propStatus" placeholder="e.g. Available">
    </div>

    <div class="filter-group">
      <label>Property Type</label>
      <input type="text" [(ngModel)]="propSearch.propertyType" name="propType" placeholder="e.g. Flat, Plot">
    </div>

    <div class="filter-group">
      <label>City</label>
      <input type="text" [(ngModel)]="propSearch.city" name="propCity" placeholder="e.g. Nagpur">
    </div>

    <div class="filter-group">
      <label>Location</label>
      <input type="text" [(ngModel)]="propSearch.location" name="propLocation" placeholder="e.g. Wardha Road">
    </div>

    <div class="filter-group">
      <label>Create Date From</label>
      <input type="date" [(ngModel)]="propSearch.createDateFrom" name="propFrom">
    </div>

    <div class="filter-group">
      <label>Create Date To</label>
      <input type="date" [(ngModel)]="propSearch.createDateTo" name="propTo">
    </div>
  </div>

  <p *ngIf="propError" style="color:#dc2626;margin:8px 0">{{ propError }}</p>

  <div class="search-actions">
    <button type="button" class="btn btn-clear" (click)="clearPropSearch()">Clear</button>
    <button type="button" class="btn btn-search" (click)="onPropSearch()">Search</button>
  </div>
</div>
'@
[IO.File]::AppendAllText((Resolve-Path $hm), $block, $utf8)
Write-Host "OK advanced-search"

# ---------- 3. property pages: ADVANCE SEARCH button ----------
$base = ".\src\app\pages\properties"
foreach ($pgName in 'all-property','my-property','available-property','backlog-property','follow-ups-property','property-todayfollowups') {
  $dir = "$base\$pgName"
  $pt = Get-ChildItem $dir -Filter *.ts   -File | Where-Object { $_.Name -notmatch 'spec' } | Select-Object -First 1
  $ph = Get-ChildItem $dir -Filter *.html -File | Select-Object -First 1
  if (-not $pt -or -not $ph) { Write-Host "SKIP $pgName : ts/html nahi mili"; continue }
  $t = [IO.File]::ReadAllText($pt.FullName); $h = [IO.File]::ReadAllLines($ph.FullName)
  if ($t -match 'openAdvancedSearch\(') { Write-Host "SKIP $pgName : pehle se hai"; continue }
  $bi = 0..($h.Length-1) | Where-Object { $h[$_] -match '^\s*<button class="btn-search-blue">ADVANCE SEARCH</button>\s*$' } | Select-Object -First 1
  if ($null -eq $bi) { Write-Host "SKIP $pgName : button line nahi mili"; continue }
  $ro = [regex]"(\r?\n\s*)onSearch\(\) \{"
  if (-not $ro.IsMatch($t)) { Write-Host "SKIP $pgName : onSearch nahi mila"; continue }
  $f2 = "`r`n  openAdvancedSearch() {`r`n    const q = String((this as any).searchQuery || '').trim();`r`n    const url = '/advanced-search?type=properties' + (q ? '&search=' + encodeURIComponent(q) : '');`r`n    window.open(url, '_blank');`r`n  }`r`n"
  foreach ($f in $pt.FullName,$ph.FullName) { Copy-Item $f "$f.bak7" -Force }
  [IO.File]::WriteAllText($pt.FullName, $ro.Replace($t, "$f2`$1onSearch() {", 1), $utf8)
  $h[$bi] = '        <button type="button" class="btn-search-blue" (click)="openAdvancedSearch()">ADVANCE SEARCH</button>'
  [IO.File]::WriteAllLines($ph.FullName, $h, $utf8)
  Write-Host "OK   $pgName"
}