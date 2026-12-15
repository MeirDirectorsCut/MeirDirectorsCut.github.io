
    // Private per-account appearance; separate from /users and legacy /siteConfig.
    function siteGoogleSession() {
      return isLoggedIn() && request.auth.token.email_verified == true
        && request.auth.token.firebase.sign_in_provider == 'google.com';
    }
    function siteEditor(uid) {
      return siteGoogleSession() && (isAdmin() || (request.auth.uid == uid && isApprovedUser()));
    }
    function siteText(value, maxLength) {
      return value is string && value.size() <= maxLength;
    }
    function siteColor(value) {
      return value is string && value.matches('^#[0-9A-Fa-f]{6}$');
    }
    function siteStyle(d) {
      return d is map && d.keys().hasOnly(['primary', 'accent', 'bg', 'bgCard', 'text', 'cardMinWidth', 'fontScale', 'radius'])
        && siteColor(d.primary) && siteColor(d.accent) && siteColor(d.bg) && siteColor(d.bgCard) && siteColor(d.text)
        && d.cardMinWidth is int && d.cardMinWidth >= 130 && d.cardMinWidth <= 260
        && d.fontScale is int && d.fontScale >= 85 && d.fontScale <= 120
        && d.radius is int && d.radius >= 8 && d.radius <= 32;
    }
    function siteBrand(d) {
      return d is map && d.keys().hasOnly(['name', 'pageTitle', 'announcement', 'announcementVisible'])
        && siteText(d.name, 80) && d.name.size() > 0
        && siteText(d.pageTitle, 80) && d.pageTitle.size() > 0
        && siteText(d.announcement, 400) && d.announcementVisible is bool;
    }
    function siteNavigation(d) {
      return d is map && d.keys().hasOnly(['recommendations', 'search', 'stats'])
        && d.recommendations is bool && d.search is bool && d.stats is bool;
    }
    function siteCatalog(d) {
      // The data-only catalog is decoded and checked item by item before use.
      // This bounded string is never used as markup, CSS or code.
      return siteText(d, 24000);
    }
    function siteSnapshot(d) {
      return d is map && d.keys().hasOnly(['brand', 'style', 'navigation', 'catalog'])
        && siteBrand(d.brand) && siteStyle(d.style) && siteNavigation(d.navigation) && siteCatalog(d.catalog);
    }
    function siteDraft() {
      let d = request.resource.data;
      return d.keys().hasOnly(['snapshot', 'baseVersion', 'revision', 'updatedAt', 'actorUid'])
        && siteSnapshot(d.snapshot) && d.baseVersion is int && d.baseVersion >= 0 && d.revision is int && d.revision > 0
        && d.updatedAt == request.time && d.actorUid == request.auth.uid;
    }
    function sitePublishDoc() {
      let d = request.resource.data;
      return d.keys().hasOnly(['snapshot', 'version', 'updatedAt', 'actorUid', 'previous'])
        && siteSnapshot(d.snapshot) && d.version is int && d.version > 0
        && d.updatedAt == request.time && d.actorUid == request.auth.uid;
    }
    match /directorSiteV2/{uid}/state/draft {
      allow get: if siteEditor(uid);
      allow create: if siteEditor(uid) && siteDraft() && request.resource.data.revision == 1;
      allow update: if siteEditor(uid) && siteDraft() && request.resource.data.revision == resource.data.revision + 1;
      allow delete: if siteEditor(uid)
        && getAfter(/databases/$(database)/documents/directorSiteV2/$(uid)/state/current).data.updatedAt == request.time;
    }
    match /directorSiteV2/{uid}/state/current {
      allow get: if siteEditor(uid);
      allow create: if siteEditor(uid) && sitePublishDoc()
        && request.resource.data.version == 1 && request.resource.data.previous == null;
      allow update: if siteEditor(uid) && sitePublishDoc()
        && request.resource.data.version == resource.data.version + 1
        && request.resource.data.previous == resource.data.snapshot;
    }
