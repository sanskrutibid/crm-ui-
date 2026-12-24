import { Component, EventEmitter, Output, inject, HostListener, ElementRef, ViewChild, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../pages/auth/auth.service';
import { PermissionService } from '../../pages/control-panel/services/permission.service';
import { NotificationService } from '../../services/notification.service';
import { GpsTrackingService } from '../../services/gps-tracking.service';
import { GpsPunchModal } from '../../pages/attendance/gps-punch-modal/gps-punch-modal';
import { GlobalSearchService, SearchResultItem } from '../../services/global-search.service';
import { EditDashboard } from '../edit-dashboard/edit-dashboard';
import { DashboardFilterService } from '../dashboard/dashboard-filter.service';
// NEW: permission-based disabled tabs
import { ACCESS_DIRECTIVES } from '../../shared/directives/access-lock.directive';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, GpsPunchModal, EditDashboard, ...ACCESS_DIRECTIVES],
  templateUrl: './header.html',
  styleUrls: ['./header.css']
})
export class Header implements OnInit {
  private authService = inject(AuthService);
  public permissionService = inject(PermissionService);
  public notificationService = inject(NotificationService);
  public gpsTrackingService = inject(GpsTrackingService);
  public globalSearchService = inject(GlobalSearchService);
  private elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private dashboardFilterService = inject(DashboardFilterService);

  userName = '';
  searchQuery = '';
  isSearchDropdownOpen = false;
  isSearchFocused = false;
  selectedIndex = -1;

  searchResults = {
    navigation: [] as SearchResultItem[],
    leads: [] as SearchResultItem[],
    contacts: [] as SearchResultItem[],
    opportunities: [] as SearchResultItem[],
    properties: [] as SearchResultItem[],
    projects: [] as SearchResultItem[],
    suggestions: [] as string[],
    totalCount: 0
  };

  @ViewChild('searchInput') searchInputRef!: ElementRef<HTMLInputElement>;

  openMenu: string | null = null;
openSubMenu: string | null = null;



// @HostListener('document:click')
// closeMenus() {
//   this.openMenu = null;
//   this.openSubMenu = null;
// }


  @HostListener('document:keydown', ['$event'])
  handleKeyboardShortcut(event: KeyboardEvent) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
      event.preventDefault();
      this.focusSearchInput();
    } else if (event.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
      event.preventDefault();
      this.focusSearchInput();
    } else if (event.key === 'Escape') {
      if (this.isSearchDropdownOpen) {
        this.closeSearchDropdown();
      }
      if (this.mobileMenuOpen) {
        this.closeMobileMenu();
      }
    }
  }
@HostListener('document:click', ['$event'])
onDocumentClick(event: MouseEvent) {
  this.openMenu = null;
  this.openSubMenu = null;
  this.isMenuOpen = false;
  this.isThemeMenuOpen = false;
  this.isNotificationOpen = false;

  if (event.target instanceof Node && !this.elementRef.nativeElement.contains(event.target)) {
    this.mobileMenuOpen = false;
  }
}

  focusSearchInput(): void {
    if (this.searchInputRef) {
      this.searchInputRef.nativeElement.focus();
    }
    this.openSearchDropdown();
  }

  openSearchDropdown(): void {
    this.isSearchDropdownOpen = true;
    this.performSearch(this.searchQuery);
  }

  closeSearchDropdown(): void {
    this.isSearchDropdownOpen = false;
    this.selectedIndex = -1;
  }

  onSearchInput(query: string): void {
    this.searchQuery = query;
  }

  performSearch(query: string): void {
    // Dropdown suggestions disabled
  }

  clearSearch(): void {
    this.searchQuery = '';
    if (this.searchInputRef) {
      this.searchInputRef.nativeElement.focus();
    }
  }

  selectResult(item: SearchResultItem): void {
    this.globalSearchService.navigateToResult(item);
  }

  onSearchSubmit(): void {
    if (this.searchQuery.trim()) {
      this.globalSearchService.executeKeywordSearch(this.searchQuery);
    }
  }

  onSuggestionClick(suggestion: string): void {
    const keyword = suggestion.replace('Search in ', '');
    this.searchQuery = keyword;
    this.onSearchSubmit();
  }

  ngOnInit() {
    if (typeof window !== 'undefined') {
      const savedAutoHide = localStorage.getItem('vaultstone_sidebar_autohide') === 'true';
      this.isSidebarAutoHide = savedAutoHide;
      document.body.classList.toggle('sidebar-autohide', savedAutoHide);

      const savedDark = localStorage.getItem('vaultstone_dark_mode') === 'true';
      this.isDarkMode = savedDark;
      document.body.classList.toggle('dark-mode', savedDark);
    }

    // NEW: Owner ne access badla ho to naya login kiye bina fresh permissions mil jayein
    if (this.authService.isAuthenticated()) {
      this.authService.refreshAccess().subscribe({ error: () => {} });
    }

    if (typeof window !== 'undefined') {
      const storedUser = localStorage.getItem('vaultstone_user');
      if (storedUser) {
        try {
          const user = JSON.parse(storedUser);
          if (user.firstName || user.lastName) {
            this.userName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
          } else if (user.name) {
            this.userName = user.name;
          }
        } catch (e) {
          console.error('Header: error parsing storedUser', e);
        }
      }
    }

    this.authService.currentUser$.subscribe(user => {
      if (user) {
        if (user.firstName || user.lastName) {
          this.userName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
        } else if (user.name) {
          this.userName = user.name;
        }
      }
    });
  }

  isSidebarOpen = false;
  isNotificationOpen = false;
  isGpsModalOpen = false;

  openGpsModal(): void {
    this.isGpsModalOpen = true;
  }

  closeGpsModal(): void {
    this.isGpsModalOpen = false;
  }

  // NEW: event param (html mein toggleNotifications($event) use hota hai)
  toggleNotifications(event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.isNotificationOpen = !this.isNotificationOpen;
  }

  markAllRead(): void {
    this.notificationService.markAllAsRead();
  }

  clearAllNotifs(): void {
    this.notificationService.clearAll();
  }

  onHamburgerClick() {
    this.isSidebarOpen = true;
  }

  closeSidebar() {
    this.isSidebarOpen = false;
  }

  toggleMobileMenu(event: Event): void {
    event.stopPropagation();
    if (this.mobileMenuOpen) {
      this.closeMobileMenu();
      return;
    }

    this.mobileMenuOpen = true;
  }

  @Output() toggleSidebar = new EventEmitter<void>();

  onToggleSidebar() {
    console.log('Header Clicked');
    this.toggleSidebar.emit();
  }

  onLogout() {
    this.authService.logout();
  }

  isThemeMenuOpen: boolean = false;

  onThemeButtonClick() {
    this.isThemeMenuOpen = !this.isThemeMenuOpen;
  }

  changeWebsiteTheme(themeName: string) {
    document.body.classList.remove(
      'theme-red',
      'theme-blue',
      'theme-green',
      'theme-dark'
    );
    document.body.classList.add(`theme-${themeName}`);
    localStorage.setItem('theme', themeName);
    this.isThemeMenuOpen = false;
  }

  // ---- Auto-hide / hover-reveal desktop navigation rail ----
  isSidebarAutoHide = false;
  private railHideTimer: ReturnType<typeof setTimeout> | null = null;

  toggleSidebarAutoHide(): void {
    this.isSidebarAutoHide = !this.isSidebarAutoHide;
    document.body.classList.toggle('sidebar-autohide', this.isSidebarAutoHide);
    document.body.classList.remove('sidebar-peek');
    if (typeof window !== 'undefined') {
      localStorage.setItem('vaultstone_sidebar_autohide', String(this.isSidebarAutoHide));
    }
  }

  onRailPointerEnter(): void {
    if (!this.isSidebarAutoHide) return;
    if (this.railHideTimer) {
      clearTimeout(this.railHideTimer);
      this.railHideTimer = null;
    }
    document.body.classList.add('sidebar-peek');
  }

  onRailPointerLeave(): void {
    if (!this.isSidebarAutoHide) return;
    if (this.railHideTimer) clearTimeout(this.railHideTimer);
    this.railHideTimer = setTimeout(() => {
      if (!this.openMenu) {
        document.body.classList.remove('sidebar-peek');
      }
      this.railHideTimer = null;
    }, 200);
  }

  // ---- Persistent dark mode toggle ----
  isDarkMode = false;

  toggleDarkMode(): void {
    this.isDarkMode = !this.isDarkMode;
    document.body.classList.toggle('dark-mode', this.isDarkMode);
    if (typeof window !== 'undefined') {
      localStorage.setItem('vaultstone_dark_mode', String(this.isDarkMode));
      window.dispatchEvent(new CustomEvent('vaultstone-theme-change', { detail: { dark: this.isDarkMode } }));
    }
  }

  isDashboardOpen = false;

  toggleDashboardMenu(): void {
    this.isDashboardOpen = !this.isDashboardOpen;
  }

  menuItems = [
    {
      title: 'Dashboard',
      icon: 'fas fa-chart-bar',
      open: false,
      children: [
        { title: 'To do list', route: '/todo-list' }
      ]
    },
    {
      title: 'Data Management',
      isHeading: true
    },
    {
      title: 'Contacts',
      icon: 'fas fa-users',
      route: '/contacts'
    },
    {
      title: 'Prospects',
      icon: 'fas fa-user-plus',
      route: '/prospects',
      badge: 'New'
    },
    {
      title: 'Leads',
      icon: 'fas fa-bullseye',
      route: '/leads'
    },
    {
      title: 'Opportunities',
      icon: 'fas fa-briefcase',
      route: '/opportunities'
    },
    {
      title: 'Properties',
      icon: 'fas fa-home',
      open: false,
      children: [
        { title: 'All Properties', route: '/properties' },
        { title: 'Add Property', route: '/properties/add' }
      ]
    },
    {
      title: 'Projects',
      icon: 'fas fa-building',
      route: '/projects'
    },
    {
      title: 'Site Visits',
      icon: 'fas fa-map-marker-alt',
      route: '/site-visits',
      badge: 'New'
    },
    {
      title: 'Marketing & Campaign',
      isHeading: true
    },
    {
      title: 'Templates',
      icon: 'fas fa-file-alt',
      route: '/templates'
    },
    {
      title: 'Campaigns',
      icon: 'fas fa-bullhorn',
      route: '/campaigns'
    },
    {
      title: 'Office Operations',
      isHeading: true
    },
    {
      title: 'Agreements',
      icon: 'fas fa-file-signature',
      route: '/agreements'
    },
    {
      title: 'Documents',
      icon: 'fas fa-folder',
      route: '/documents'
    },
    {
      title: 'Reports',
      icon: 'fas fa-chart-line',
      route: '/reports'
    },
    {
      title: 'Attendance & Tracking',
      icon: 'fas fa-user-clock',
      route: '/attendance'
    },
    {
      title: 'Communication',
      isHeading: true
    },
    {
      title: 'Mailbox',
      icon: 'fas fa-envelope',
      route: '/mailbox'
    },
    {
      title: 'Messages',
      icon: 'fas fa-comments',
      route: '/messages'
    },
    {
      title: 'Control Panel',
      isHeading: true
    },
    {
      title: 'API Configurations',
      icon: 'fas fa-cogs',
      route: '/api-config'
    }
  ];

  toggleMenu(item: any) {
    item.open = !item.open;
  }

isMenuOpen = false;
mobileMenuOpen = false;


toggleMenu1() {
  this.isMenuOpen = !this.isMenuOpen;
}

/** Settings -> Edit Dashboard */
openEditDashboard() {
  this.isMenuOpen = false;
  this.dashboardFilterService.openEditor();
}
logout() {
  console.log('Logout');
}

closeMobileMenu(): void {
  this.mobileMenuOpen = false;
  this.openMenu = null;
  this.openSubMenu = null;
}

onNavigationClick(event: MouseEvent): void {
  if (!this.mobileMenuOpen || !(event.target instanceof Element)) {
    return;
  }

  if (event.target.closest('a[routerLink]')) {
    this.closeMobileMenu();
  }
}

toggleDropdown(menu: string): void {
  if (this.openMenu === menu) {
    this.openMenu = null;
    this.openSubMenu = null;
    return;
  }

  this.openMenu = menu;
  this.openSubMenu = null;
  this.revealExpandedMenu();
}

toggleSubMenu(menu: string): void {
  this.openSubMenu =
    this.openSubMenu === menu ? null : menu;

  this.revealExpandedMenu();
}

private revealExpandedMenu(): void {
  const isMobile = window.matchMedia('(max-width: 992px)').matches;
  if (isMobile && !this.mobileMenuOpen) {
    return;
  }

  window.setTimeout(() => {
    const navigation = this.elementRef.nativeElement.querySelector<HTMLElement>('#primary-navigation');
    const expandedMenu =
      navigation?.querySelector<HTMLElement>('.submenu-level-2.show') ??
      navigation?.querySelector<HTMLElement>('.dropdown-menu-custom.show');

    if (!navigation || !expandedMenu || (window.matchMedia('(max-width: 992px)').matches && !this.mobileMenuOpen)) {
      return;
    }

    const navigationBounds = navigation.getBoundingClientRect();
    const expandedMenuBounds = expandedMenu.getBoundingClientRect();
    const clippedBottom = expandedMenuBounds.bottom - navigationBounds.bottom;

    if (clippedBottom > 0) {
      navigation.scrollBy({ top: clippedBottom + 16, behavior: 'smooth' });
    }
  }, 320);
}
}