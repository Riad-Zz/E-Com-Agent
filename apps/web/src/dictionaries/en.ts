export interface Dictionary {
  common: {
    brandName: string;
    languageToggleLabel: string;
    languageName: string;
    loading: string;
    currencyLabel: string;
    inStock: string;
    lowStock: string;
    outOfStock: string;
    all: string;
    save: string;
    cancel: string;
    back: string;
    close: string;
    noticeLabel: string;
    viewAll: string;
    submit: string;
    demoRoleTitle: string;
    switchGuest: string;
    switchUser: string;
    switchAdmin: string;
    adminDashboard: string;
    myAccount: string;
    logout: string;
  };
  nav: {
    home: string;
    shop: string;
    ourStory: string;
    blog: string;
    contactUs: string;
    searchPlaceholder: string;
    searchLabel: string;
    wishlistLabel: string;
    cartLabel: string;
    login: string;
    accountMenu: string;
    allCategories: string;
    signedOutSubtitle: string;
    createAccount: string;
    myProfile: string;
    myOrders: string;
    customerRole: string;
    popularSearches: string;
    searchViewAllResults: string;
    searchNoResults: string;
    searchHint: string;
    clearSearch: string;
    megaMenu: {
      men: string;
      women: string;
      footwear: string;
      kids: string;
      electronics: string;
      appliances: string;
      winter: string;
      indianFestive: string;
      westernWear: string;
      productFeatures: string;
      links: {
        tShirts: string;
        casualShirts: string;
        formalShirts: string;
        jackets: string;
        blazersCoats: string;
        kurtasSuits: string;
        sarees: string;
        ethnicWear: string;
        lehengaCholis: string;
        flats: string;
        casualShoes: string;
        heels: string;
        boots: string;
        sportsShoes: string;
        dresses: string;
        jumpsuits: string;
        partyWear: string;
        trackPants: string;
        valuePack: string;
        headphones: string;
        smartWatches: string;
        computing: string;
        gaming: string;
        coffeeBrewing: string;
        airCare: string;
        kitchenCooking: string;
        floorCare: string;
        trenchCoats: string;
        winterJackets: string;
        viewer360: string;
        productVideo: string;
      };
    };
  };
  home: {
    heroEyebrow: string;
    heroTitle: string;
    heroDiscount: string;
    heroCta: string;
    heroWatermark: string;
    heroElectronicsEyebrow: string;
    heroElectronicsTitle: string;
    heroElectronicsDiscount: string;
    heroElectronicsCta: string;
    heroAppliancesEyebrow: string;
    heroAppliancesTitle: string;
    heroAppliancesDiscount: string;
    heroAppliancesCta: string;
    heroWinterEyebrow: string;
    heroWinterTitle: string;
    heroWinterDiscount: string;
    heroWinterCta: string;
    viewAll: string;
    itemsCount: string;
    quickAdd: string;
    featuredDealBadge: string;
    shopDealCta: string;
    editorialTitle: string;
    editorialDesc: string;
    editorialCta: string;
    editorialKicker: string;
    editorialRightTitle: string;
    editorialRightSubtitle: string;
    reviewsSuffix: string;
    confirmAndAdd: string;
    topPickBadge: string;
    viewDetails: string;
    categoriesTitle: string;
    bestsellerTitle: string;
    addToCart: string;
    addedToCart: string;
    addedToWishlist: string;
    removedFromWishlist: string;
    quickView: string;
    compare: string;
    dealsTitle: string;
    dealsDescription: string;
    dealsCta: string;
    dealsBrowseAll: string;
    electronicsTitle: string;
    appliancesTitle: string;
    winterTitle: string;
    showAll: string;
    days: string;
    hours: string;
    mins: string;
    secs: string;
    testimonialsTitle: string;
    guarantees: {
      shippingTitle: string;
      shippingDesc: string;
      guaranteeTitle: string;
      guaranteeDesc: string;
      supportTitle: string;
      supportDesc: string;
      paymentTitle: string;
      paymentDesc: string;
    };
  };
  shop: {
    breadcrumbHome: string;
    breadcrumbShop: string;
    allProductsTitle: string;
    searchPlaceholder: string;
    showingResults: string;
    sortBy: string;
    sortLatest: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    sortRating: string;
    filtersTitle: string;
    categoriesHeading: string;
    priceHeading: string;
    colorHeading: string;
    sizeHeading: string;
    availabilityHeading: string;
    inStockOnly: string;
    clearFilters: string;
    emptyTitle: string;
    emptyDescription: string;
    previous: string;
    next: string;
    gridView: string;
    listView: string;
  };
  product: {
    reviewsCount: string;
    colorLabel: string;
    sizeLabel: string;
    quantityLabel: string;
    addToCart: string;
    selectVariantPrompt: string;
    variantOutOfStock: string;
    variantStockCapped: string;
    viewDetails: string;
    onlyLeft: string;
    tabs: {
      descriptions: string;
      additionalInfo: string;
      reviews: string;
    };
    customerReviews: string;
    noReviews: string;
    addReviewTitle: string;
    ratingLabel: string;
    nameLabel: string;
    emailLabel: string;
    titleLabel: string;
    commentLabel: string;
    reviewSubmitted: string;
    relatedProducts: string;
  };
  auth: {
    welcomeTitle: string;
    loginSubtitle: string;
    emailLabel: string;
    passwordLabel: string;
    rememberMe: string;
    forgotPassword: string;
    loginButton: string;
    noAccountPrompt: string;
    createAccountLink: string;
    signupTitle: string;
    signupSubtitle: string;
    firstNameLabel: string;
    lastNameLabel: string;
    agreeTerms: string;
    signupButton: string;
    haveAccountPrompt: string;
    loginLink: string;
    forgotTitle: string;
    forgotSubtitle: string;
    sendOtpButton: string;
    otpTitle: string;
    otpSubtitle: string;
    verifyButton: string;
    newPasswordTitle: string;
    newPasswordSubtitle: string;
    newPasswordLabel: string;
    resetPasswordButton: string;
    demoQuickTitle: string;
    demoUserCta: string;
    demoAdminCta: string;
    errors: {
      invalidCredentials: string;
      restrictedAccount: string;
      invalidEmail: string;
      passwordMin: string;
      requiredField: string;
      acceptTerms: string;
      invalidOtp: string;
      emailAlreadyUsed: string;
    };
    success: {
      loggedIn: string;
      registered: string;
      otpSent: string;
      passwordReset: string;
    };
  };
  footer: {
    phone: string;
    email: string;
    address: string;
    informationHeading: string;
    serviceHeading: string;
    subscribeHeading: string;
    subscribeDesc: string;
    subscribePlaceholder: string;
    subscribeSuccess: string;
    copyright: string;
    links: {
      myAccount: string;
      login: string;
      myCart: string;
      myWishlist: string;
      checkout: string;
      aboutUs: string;
      careers: string;
      deliveryInfo: string;
      privacyPolicy: string;
      termsConditions: string;
    };
  };
  cart: {
    pageTitle: string;
    productsCol: string;
    priceCol: string;
    quantityCol: string;
    subtotalCol: string;
    subtotalLabel: string;
    discountLabel: string;
    promoLabel: string;
    promoPlaceholder: string;
    applyCta: string;
    removePromo: string;
    promoApplied: string;
    promoInvalid: string;
    promoMinSubtotal: string;
    deliveryLabel: string;
    freeDelivery: string;
    grandTotalLabel: string;
    proceedToCheckout: string;
    signInRequiredNotice: string;
    emptyTitle: string;
    emptyDescription: string;
    continueShopping: string;
    removeItemLabel: string;
    mergeCappedNotice: string;
  };
  wishlist: {
    pageTitle: string;
    moveToCart: string;
    chooseVariantTitle: string;
    removeLabel: string;
    emptyTitle: string;
    emptyDescription: string;
    movedToCart: string;
  };
  checkout: {
    pageTitle: string;
    stepAddress: string;
    stepPayment: string;
    stepReview: string;
    shippingTitle: string;
    selectAddressTitle: string;
    selectAddressDesc: string;
    deliverHere: string;
    addNewAddressTitle: string;
    fullNameLabel: string;
    mobileLabel: string;
    buildingLabel: string;
    streetLabel: string;
    cityLabel: string;
    selectCityPlaceholder: string;
    postalCodeLabel: string;
    regionLabel: string;
    selectRegionPlaceholder: string;
    defaultAddressLabel: string;
    addNewAddressCta: string;
    updateAddressCta: string;
    editCta: string;
    deleteCta: string;
    paymentTitle: string;
    selectPaymentTitle: string;
    cardMethodLabel: string;
    cardNumberLabel: string;
    cardHolderLabel: string;
    expiryLabel: string;
    cvvLabel: string;
    addCardCta: string;
    applePayLabel: string;
    googlePayLabel: string;
    codLabel: string;
    continueCta: string;
    reviewTitle: string;
    estimatedDelivery: string;
    shippingAddressHeading: string;
    paymentMethodHeading: string;
    placeOrderCta: string;
    gatewayTitle: string;
    gatewayDesc: string;
    gatewayAmountLabel: string;
    gatewayApprove: string;
    gatewaySimulateFail: string;
    gatewayFailedError: string;
    confirmedTitle: string;
    confirmedDesc: string;
    orderReferenceLabel: string;
    viewOrderCta: string;
    backHomeCta: string;
    insufficientStockError: string;
    selectAddressError: string;
    cardRequiredError: string;
    cardAddedToast: string;
    addressAddedToast: string;
  };
  account: {
    pageTitle: string;
    greeting: string;
    nav: {
      profile: string;
      orders: string;
      wishlists: string;
      addresses: string;
      cards: string;
      notifications: string;
      settings: string;
    };
    profile: {
      editProfile: string;
      saveChanges: string;
      firstName: string;
      lastName: string;
      phone: string;
      email: string;
      address: string;
      updatedToast: string;
    };
    orders: {
      searchPlaceholder: string;
      filterLabel: string;
      allStatuses: string;
      qtyLabel: string;
      viewOrder: string;
      writeReview: string;
      cancelOrder: string;
      cancelBlockedHint: string;
      cancelDialogTitle: string;
      cancelDialogDesc: string;
      confirmCancel: string;
      canceledToast: string;
      emptyTitle: string;
      emptyDesc: string;
      statusLabels: {
        Pending: string;
        Processing: string;
        Shipping: string;
        Delivered: string;
        Canceled: string;
      };
      statusMessages: {
        Pending: string;
        Processing: string;
        Shipping: string;
        Delivered: string;
        Canceled: string;
      };
    };
    addresses: {
      addNew: string;
      defaultBadge: string;
      emptyTitle: string;
      emptyDesc: string;
      deletedToast: string;
    };
    cards: {
      addNew: string;
      brandLabel: string;
      cardLabel: string;
      emptyTitle: string;
      emptyDesc: string;
      deletedToast: string;
    };
    notifications: {
      markAllRead: string;
      unreadLabel: string;
      emptyTitle: string;
      emptyDesc: string;
    };
    settings: {
      appearanceTitle: string;
      appearanceDesc: string;
      appearanceLight: string;
      languageTitle: string;
      languageDesc: string;
      twoFactorTitle: string;
      twoFactorDesc: string;
      pushTitle: string;
      pushDesc: string;
      desktopTitle: string;
      desktopDesc: string;
      emailTitle: string;
      emailDesc: string;
      savedToast: string;
    };
  };
  admin: {
    guard: {
      accessDeniedTitle: string;
      accessDeniedDesc: string;
      goToLogin: string;
      backToStore: string;
    };
    nav: {
      dashboardsGroup: string;
      moreGroup: string;
      overview: string;
      orders: string;
      inventory: string;
      transactions: string;
      shipping: string;
      users: string;
      help: string;
      settings: string;
      storefront: string;
      logout: string;
      menuLabel: string;
    };
    topbar: {
      searchPlaceholder: string;
      notificationsTitle: string;
      noAlerts: string;
      pendingOrdersAlert: string;
      lowStockAlert: string;
      viewOrders: string;
      viewInventory: string;
      adminBadge: string;
      searchOpenLabel: string;
      searchHint: string;
      ordersSection: string;
      productsSection: string;
      usersSection: string;
      noSearchResults: string;
    };
    overview: {
      title: string;
      subtitle: string;
      periodBadge: string;
      exportCsv: string;
      exportedToast: string;
      kpis: {
        totalRevenue: string;
        totalOrders: string;
        unitsSold: string;
        customers: string;
        excludingCanceled: string;
        activeCountNote: string;
        registeredCountNote: string;
      };
      chartTitle: string;
      chartSubtitle: string;
      seriesTotalRevenue: string;
      seriesDeliveredRevenue: string;
      timeframeDaily: string;
      timeframeWeekly: string;
      timeframeMonthly: string;
      regionalTitle: string;
      regionalSubtitle: string;
      ordersSuffix: string;
      topProductsTitle: string;
      filterAllCategories: string;
      productIdCol: string;
      productCol: string;
      categoryCol: string;
      unitsCol: string;
      statusCol: string;
      revenueCol: string;
      emptySalesTitle: string;
    };
    inventory: {
      title: string;
      subtitle: string;
      addProductCta: string;
      exportCsv: string;
      stockHistoryTitle: string;
      totalStockLabel: string;
      skuVariantsLabel: string;
      topCategoriesTitle: string;
      lowStockAlertsTitle: string;
      criticalLabel: string;
      lowLabel: string;
      belowSafeTitle: string;
      restockNow: string;
      unitsSuffix: string;
      searchPlaceholder: string;
      filterAll: string;
      expandVariants: string;
      collapseVariants: string;
      productIdCol: string;
      productCol: string;
      categoryCol: string;
      stockCol: string;
      statusCol: string;
      actionsCol: string;
      editStock: string;
      variantsHeading: string;
      colorCol: string;
      sizeCol: string;
      stockDialogTitle: string;
      stockDialogDesc: string;
      saveStock: string;
      stockUpdatedToast: string;
      negativeStockError: string;
      integerStockError: string;
      emptyTitle: string;
    };
    addProduct: {
      dialogTitle: string;
      dialogDesc: string;
      imagesLabel: string;
      uploadImagesCta: string;
      uploadHint: string;
      presetImagesLabel: string;
      brandLabel: string;
      nameArLabel: string;
      nameEnLabel: string;
      descArLabel: string;
      descEnLabel: string;
      categoryLabel: string;
      subcategoryLabel: string;
      priceLabel: string;
      originalPriceLabel: string;
      tagsLabel: string;
      tagsHint: string;
      featuredLabel: string;
      dealLabel: string;
      variantMatrixLabel: string;
      colorsLabel: string;
      sizesLabel: string;
      customColorLabel: string;
      addCustomColor: string;
      addVariantRow: string;
      removeRow: string;
      stockCol: string;
      saveProductCta: string;
      createdToast: string;
      validationError: string;
      variantRequiredError: string;
      negativeStockError: string;
      priceInvalidError: string;
    };
    orders: {
      title: string;
      subtitle: string;
      exportCsv: string;
      tabs: {
        active: string;
        all: string;
        Pending: string;
        Processing: string;
        Shipping: string;
        Delivered: string;
        Canceled: string;
      };
      searchPlaceholder: string;
      sortNewest: string;
      sortOldest: string;
      sortHighest: string;
      orderIdCol: string;
      customerCol: string;
      itemsCol: string;
      dateCol: string;
      paymentCol: string;
      totalCol: string;
      statusCol: string;
      actionCol: string;
      viewManage: string;
      moreItemsSuffix: string;
      modalTitle: string;
      customerInfoHeading: string;
      deliveryAddressHeading: string;
      paymentHeading: string;
      lineItemsHeading: string;
      unitPriceCol: string;
      qtyCol: string;
      lineTotalCol: string;
      rejectionReasonLabel: string;
      rejectionPlaceholder: string;
      acceptOrder: string;
      rejectOrder: string;
      markShipping: string;
      markDelivered: string;
      cancelOrder: string;
      cancelBlockedNotice: string;
      statusUpdatedToast: string;
      rejectedToast: string;
      emptyTitle: string;
      emptyDesc: string;
    };
    users: {
      title: string;
      subtitle: string;
      totalUsers: string;
      adminUsers: string;
      restrictedUsers: string;
      tabs: {
        all: string;
        User: string;
        Admin: string;
        Restricted: string;
      };
      searchPlaceholder: string;
      userCol: string;
      emailCol: string;
      phoneCol: string;
      roleCol: string;
      statusCol: string;
      ordersCol: string;
      spentCol: string;
      actionCol: string;
      viewDetails: string;
      roleUser: string;
      roleAdmin: string;
      activeBadge: string;
      restrictedBadge: string;
      modalTitle: string;
      profileSummary: string;
      joinedLabel: string;
      orderSummary: string;
      ordersCountLabel: string;
      totalSpentLabel: string;
      recentOrdersLabel: string;
      noUserOrders: string;
      roleControlLabel: string;
      accessControlLabel: string;
      restrictAccount: string;
      restoreAccount: string;
      selfProtectionNotice: string;
      roleUpdatedToast: string;
      accessUpdatedToast: string;
      emptyTitle: string;
    };
    transactions: {
      title: string;
      subtitle: string;
      settledPayments: string;
      pendingCod: string;
      refundedCanceled: string;
      filterAllMethods: string;
      txnIdCol: string;
      orderRefCol: string;
      customerCol: string;
      methodCol: string;
      dateCol: string;
      amountCol: string;
      statusCol: string;
      statusPaid: string;
      statusPendingCod: string;
      statusRefunded: string;
      emptyTitle: string;
    };
    shipping: {
      title: string;
      subtitle: string;
      readyToShip: string;
      inTransit: string;
      deliveredCount: string;
      shipmentsSuffix: string;
      readyShort: string;
      transitShort: string;
      deliveredShort: string;
      activeQueueTotalLabel: string;
      regionalHubsTitle: string;
      deliveryRulesTitle: string;
      standardFeeLabel: string;
      freeThresholdLabel: string;
      dispatchAction: string;
      deliverAction: string;
      updatedToast: string;
      orderCol: string;
      customerCol: string;
      destinationCol: string;
      statusCol: string;
      actionCol: string;
      emptyTitle: string;
    };
    settings: {
      title: string;
      subtitle: string;
      storeProfileTitle: string;
      storeNameLabel: string;
      supportEmailLabel: string;
      currencyLabel: string;
      deliveryFeeLabel: string;
      freeThresholdLabel: string;
      promoCodesTitle: string;
      adminPrefsTitle: string;
      languageTitle: string;
      languageDesc: string;
      twoFactorTitle: string;
      twoFactorDesc: string;
      emailAlertsTitle: string;
      emailAlertsDesc: string;
      savedToast: string;
    };
    help: {
      title: string;
      subtitle: string;
      searchPlaceholder: string;
      supportTitle: string;
      supportDesc: string;
      emailLabel: string;
      phoneLabel: string;
      hoursLabel: string;
      hoursValue: string;
      guidesTitle: string;
      guides: Array<{
        id: string;
        title: string;
        summary: string;
      }>;
    };
  };
}

export const enDictionary: Dictionary = {
  common: {
    brandName: "UNeed",
    languageToggleLabel: "العربية",
    languageName: "English",
    loading: "Loading…",
    currencyLabel: "SAR",
    inStock: "In Stock",
    lowStock: "Low Stock",
    outOfStock: "Out of Stock",
    all: "All",
    save: "Save",
    cancel: "Cancel",
    back: "Back",
    close: "Close",
    noticeLabel: "Notice",
    viewAll: "View All",
    submit: "Submit",
    demoRoleTitle: "Quick Role Switch (Demo)",
    switchGuest: "Guest",
    switchUser: "User (Sara)",
    switchAdmin: "Admin (Faisal)",
    adminDashboard: "Admin Dashboard",
    myAccount: "My Account",
    logout: "Sign Out",
  },
  nav: {
    home: "Home",
    shop: "Shop",
    ourStory: "Our Story",
    blog: "Blog",
    contactUs: "Contact Us",
    searchPlaceholder: "Search products…",
    searchLabel: "Search",
    wishlistLabel: "Wishlist",
    cartLabel: "Shopping Bag",
    login: "Login",
    accountMenu: "Account Menu",
    allCategories: "All Categories",
    signedOutSubtitle: "Sign in to manage orders & wishlist",
    createAccount: "Create Account",
    myProfile: "My Profile",
    myOrders: "My Orders",
    customerRole: "Customer",
    popularSearches: "Popular Categories",
    searchViewAllResults: "View all results",
    searchNoResults: "No matching products found.",
    searchHint: "Type a product name, brand, or category…",
    clearSearch: "Clear search",
    megaMenu: {
      men: "Men",
      women: "Women",
      footwear: "Footwear",
      kids: "Kids",
      electronics: "Electronics & Gadgets",
      appliances: "Home Appliances",
      winter: "Winter Wear",
      indianFestive: "Indian & Festive Wear",
      westernWear: "Western Wear",
      productFeatures: "Product Features",
      links: {
        tShirts: "T-Shirts",
        casualShirts: "Casual Shirts",
        formalShirts: "Formal Shirts",
        jackets: "Jackets",
        blazersCoats: "Blazers & Coats",
        kurtasSuits: "Kurtas & Suits",
        sarees: "Sarees",
        ethnicWear: "Ethnic Wear",
        lehengaCholis: "Lehenga Cholis",
        flats: "Flats",
        casualShoes: "Casual Shoes",
        heels: "Heels",
        boots: "Boots",
        sportsShoes: "Sports Shoes & Floaters",
        dresses: "Dresses",
        jumpsuits: "Jumpsuits",
        partyWear: "Party Wear",
        trackPants: "Track Pants",
        valuePack: "Value Pack",
        headphones: "Audio & Headphones",
        smartWatches: "Smart Watches",
        computing: "MacBook & Keyboards",
        gaming: "PS5 & Controllers",
        coffeeBrewing: "Espresso & Coffee",
        airCare: "Air Purifiers",
        kitchenCooking: "Air Fryers & Kitchen",
        floorCare: "Robot Vacuums",
        trenchCoats: "Trench & Overcoats",
        winterJackets: "Winter & Ski Jackets",
        viewer360: "360 Product Viewer",
        productVideo: "Product with Video",
      },
    },
  },
  home: {
    heroEyebrow: "Classic Exclusive",
    heroTitle: "Women's Collection",
    heroDiscount: "UP TO 40% OFF",
    heroCta: "Shop Now",
    heroWatermark: "BESTSELLER",
    heroElectronicsEyebrow: "Smart Living Edit",
    heroElectronicsTitle: "Electronics & Gadgets",
    heroElectronicsDiscount: "UP TO 30% OFF",
    heroElectronicsCta: "Shop Electronics",
    heroAppliancesEyebrow: "Modern Saudi Home",
    heroAppliancesTitle: "Home Appliances",
    heroAppliancesDiscount: "FREE KSA DELIVERY",
    heroAppliancesCta: "Shop Appliances",
    heroWinterEyebrow: "Seasonal Capsule",
    heroWinterTitle: "Winter Sale",
    heroWinterDiscount: "UP TO 35% OFF OUTERWEAR",
    heroWinterCta: "Shop Winter Sale",
    viewAll: "View All",
    itemsCount: "{count} items",
    quickAdd: "Quick Add",
    featuredDealBadge: "Featured Deal",
    shopDealCta: "Shop Deal Now",
    editorialTitle: "Effortless outer layers designed for cold-weather elegance",
    editorialDesc: "Up to 35% Off Outerwear",
    editorialCta: "Explore Collection",
    editorialKicker: "The Winter Edit",
    editorialRightTitle: "UNeed Atelier — Curated Quality",
    editorialRightSubtitle: "Tailored Coats, Jackets & Knitwear",
    reviewsSuffix: "reviews",
    confirmAndAdd: "Confirm & Add",
    topPickBadge: "Top Pick",
    viewDetails: "View Details",
    categoriesTitle: "Shop by Categories",
    bestsellerTitle: "Our Bestsellers",
    addToCart: "Add to Cart",
    addedToCart: "Added to your shopping bag.",
    addedToWishlist: "Saved to wishlist.",
    removedFromWishlist: "Removed from wishlist.",
    quickView: "Quick View",
    compare: "Compare",
    dealsTitle: "Deals of the Month",
    dealsDescription:
      "Curated seasonal highlights across ready-to-wear, footwear, and leather accessories—available across Saudi Arabia with fast delivery.",
    dealsCta: "View All Products",
    dealsBrowseAll: "Browse All Deals",
    electronicsTitle: "Electronics & Gadgets",
    appliancesTitle: "Home Appliances Collection",
    winterTitle: "Our Winter Collection",
    showAll: "Show All",
    days: "Days",
    hours: "Hours",
    mins: "Mins",
    secs: "Secs",
    testimonialsTitle: "What Our Customers Say",
    guarantees: {
      shippingTitle: "Free Shipping",
      shippingDesc: "Free shipping for order above 150 SAR",
      guaranteeTitle: "Money Guarantee",
      guaranteeDesc: "Within 30 days for an exchange",
      supportTitle: "Online Support",
      supportDesc: "24 hours a day, 7 days a week",
      paymentTitle: "Flexible Payment",
      paymentDesc: "Pay with Mada, Visa, or Cash",
    },
  },
  shop: {
    breadcrumbHome: "Home",
    breadcrumbShop: "Shop",
    allProductsTitle: "All Products",
    searchPlaceholder: "Search by product or brand…",
    showingResults: "Showing {count} of {total} results",
    sortBy: "Sort by",
    sortLatest: "Sort by latest",
    sortPriceAsc: "Price: Low to High",
    sortPriceDesc: "Price: High to Low",
    sortRating: "Top Rated",
    filtersTitle: "Filters",
    categoriesHeading: "Product Categories",
    priceHeading: "Filter by Price",
    colorHeading: "Filter by Color",
    sizeHeading: "Filter by Size",
    availabilityHeading: "Availability",
    inStockOnly: "In Stock Only",
    clearFilters: "Reset Filters",
    emptyTitle: "No products match your filters",
    emptyDescription:
      "Try clearing one or more filters or searching with a different product name.",
    previous: "Previous",
    next: "Next",
    gridView: "Grid view",
    listView: "List view",
  },
  product: {
    reviewsCount: "Reviews",
    colorLabel: "Color",
    sizeLabel: "Size",
    quantityLabel: "Quantity",
    addToCart: "Add to Cart",
    selectVariantPrompt: "Selected color and size",
    variantOutOfStock: "This color and size combination is currently out of stock.",
    variantStockCapped: "Maximum available stock ({count}) is now in your bag.",
    viewDetails: "View Details",
    onlyLeft: "Only {count} left in stock",
    tabs: {
      descriptions: "Descriptions",
      additionalInfo: "Additional Information",
      reviews: "Reviews",
    },
    customerReviews: "Customer Reviews",
    noReviews: "No reviews yet. Be the first to review this item.",
    addReviewTitle: "Add your Review",
    ratingLabel: "Your Rating",
    nameLabel: "Name",
    emailLabel: "Email Address",
    titleLabel: "Review Headline",
    commentLabel: "Your Review",
    reviewSubmitted: "Review published.",
    relatedProducts: "Related Products",
  },
  auth: {
    welcomeTitle: "Welcome",
    loginSubtitle: "Please login here",
    emailLabel: "Email Address",
    passwordLabel: "Password",
    rememberMe: "Remember Me",
    forgotPassword: "Forgot Password?",
    loginButton: "Login",
    noAccountPrompt: "Don't have an account?",
    createAccountLink: "Sign up",
    signupTitle: "Create New Account",
    signupSubtitle: "Please enter details",
    firstNameLabel: "First Name",
    lastNameLabel: "Last Name",
    agreeTerms: "I agree to the Terms & Conditions",
    signupButton: "Signup",
    haveAccountPrompt: "Already have an account?",
    loginLink: "Login",
    forgotTitle: "Forgot Password",
    forgotSubtitle:
      "Enter your registered email address. We'll send you a code to reset your password.",
    sendOtpButton: "Send OTP",
    otpTitle: "Enter OTP",
    otpSubtitle: "We have shared a 5-digit code to your registered email address",
    verifyButton: "Verify",
    newPasswordTitle: "Set New Password",
    newPasswordSubtitle: "Choose a new password for your UNeed account.",
    newPasswordLabel: "New Password",
    resetPasswordButton: "Update Password",
    demoQuickTitle: "Quick Role Access (Demo)",
    demoUserCta: "Sign in as User (Sara)",
    demoAdminCta: "Sign in as Admin (Faisal)",
    errors: {
      invalidCredentials: "Invalid email or password.",
      restrictedAccount: "This account is currently restricted. Contact an administrator.",
      invalidEmail: "Enter a valid email address.",
      passwordMin: "Password must be at least 6 characters.",
      requiredField: "This field is required.",
      acceptTerms: "You must agree to the Terms & Conditions.",
      invalidOtp: "Enter the 5-digit verification code (demo: 31245).",
      emailAlreadyUsed: "An account with this email already exists.",
    },
    success: {
      loggedIn: "Signed in successfully.",
      registered: "Account created successfully.",
      otpSent: "Verification code sent (demo code: 31245).",
      passwordReset: "Password updated. You can now sign in.",
    },
  },
  footer: {
    phone: "+966 11 555 0127",
    email: "support@uneed.sa",
    address: "Olaya District, King Fahd Road, Riyadh 12211, Saudi Arabia",
    informationHeading: "Information",
    serviceHeading: "Service",
    subscribeHeading: "Subscribe",
    subscribeDesc:
      "Enter your email below to be the first to know about new collections and product launches.",
    subscribePlaceholder: "Your Email",
    subscribeSuccess: "Subscribed to UNeed updates.",
    copyright: "©2026 UNeed All Rights are reserved",
    links: {
      myAccount: "My Account",
      login: "Login",
      myCart: "My Cart",
      myWishlist: "My Wishlist",
      checkout: "Checkout",
      aboutUs: "About Us",
      careers: "Careers",
      deliveryInfo: "Delivery Information",
      privacyPolicy: "Privacy Policy",
      termsConditions: "Terms & Conditions",
    },
  },
  cart: {
    pageTitle: "Shopping Bag",
    productsCol: "Products",
    priceCol: "Price",
    quantityCol: "Quantity",
    subtotalCol: "Subtotal",
    subtotalLabel: "Subtotal",
    discountLabel: "Discount",
    promoLabel: "Enter Discount Code",
    promoPlaceholder: "FLAT50",
    applyCta: "Apply",
    removePromo: "Remove",
    promoApplied: "Discount code {code} applied.",
    promoInvalid: "Invalid discount code. Try FLAT50 or UNEED10.",
    promoMinSubtotal: "Minimum subtotal not reached for this code.",
    deliveryLabel: "Delivery Charge",
    freeDelivery: "Free",
    grandTotalLabel: "Grand Total",
    proceedToCheckout: "Proceed to Checkout",
    signInRequiredNotice: "Please sign in to proceed with checkout. Your bag items remain saved.",
    emptyTitle: "Your shopping bag is empty",
    emptyDescription: "Browse the UNeed catalog to add outfits, bags, and accessories.",
    continueShopping: "Browse Shop",
    removeItemLabel: "Remove item",
    mergeCappedNotice: "Some items in your merged bag were adjusted to available variant stock.",
  },
  wishlist: {
    pageTitle: "My Wishlists",
    moveToCart: "Move to Cart",
    chooseVariantTitle: "Choose Color & Size",
    removeLabel: "Remove from Wishlist",
    emptyTitle: "Your wishlist is empty",
    emptyDescription: "Save pieces you love while browsing UNeed.",
    movedToCart: "Moved item to your shopping bag.",
  },
  checkout: {
    pageTitle: "Shipping Address",
    stepAddress: "Address",
    stepPayment: "Payment Method",
    stepReview: "Review",
    shippingTitle: "Shipping Address",
    selectAddressTitle: "Select a delivery address",
    selectAddressDesc: "Choose an existing address below or add a new delivery address.",
    deliverHere: "Deliver Here",
    addNewAddressTitle: "Add a new address",
    fullNameLabel: "Full Name",
    mobileLabel: "Mobile Number",
    buildingLabel: "Flat, House no., Building, Apartment",
    streetLabel: "District / Street",
    cityLabel: "City",
    selectCityPlaceholder: "Select City",
    postalCodeLabel: "Postal Code",
    regionLabel: "Region",
    selectRegionPlaceholder: "Select Region",
    defaultAddressLabel: "Use as my default address",
    addNewAddressCta: "Add New Address",
    updateAddressCta: "Save Address",
    editCta: "Edit",
    deleteCta: "Delete",
    paymentTitle: "Payment Method",
    selectPaymentTitle: "Select a payment method",
    cardMethodLabel: "Debit/Credit Card (Mada / Visa / Mastercard)",
    cardNumberLabel: "Card Number",
    cardHolderLabel: "Cardholder Name",
    expiryLabel: "Expiry Date",
    cvvLabel: "CVV",
    addCardCta: "Add Card",
    applePayLabel: "Apple Pay",
    googlePayLabel: "Google Pay",
    codLabel: "Cash on Delivery",
    continueCta: "Continue",
    reviewTitle: "Review Your Order",
    estimatedDelivery: "Estimated delivery:",
    shippingAddressHeading: "Shipping Address",
    paymentMethodHeading: "Payment Method",
    placeOrderCta: "Place Order",
    gatewayTitle: "UNeed Mock Payment Gateway",
    gatewayDesc: "Simulated payment verification for test checkout (no real charge is made).",
    gatewayAmountLabel: "Amount to Authorize",
    gatewayApprove: "Approve Payment",
    gatewaySimulateFail: "Simulate Failure",
    gatewayFailedError: "Payment authorization declined in simulation. Your bag was not modified.",
    confirmedTitle: "Your order is confirmed",
    confirmedDesc: "Thanks for shopping with UNeed! Your order is recorded and preparing for dispatch.",
    orderReferenceLabel: "Order Reference",
    viewOrderCta: "View Order",
    backHomeCta: "Back to Home",
    insufficientStockError: "Live stock changed for {items}. Please adjust quantity in your bag.",
    selectAddressError: "Please select or add a delivery address.",
    cardRequiredError: "Please add and select a card to continue with card payment.",
    cardAddedToast: "Card saved for checkout.",
    addressAddedToast: "Address saved.",
  },
  account: {
    pageTitle: "My Profile",
    greeting: "Hello",
    nav: {
      profile: "Personal Information",
      orders: "My Orders",
      wishlists: "My Wishlists",
      addresses: "Manage Addresses",
      cards: "Saved Cards",
      notifications: "Notifications",
      settings: "Settings",
    },
    profile: {
      editProfile: "Edit Profile",
      saveChanges: "Save Changes",
      firstName: "First Name",
      lastName: "Last Name",
      phone: "Phone Number",
      email: "Email Address",
      address: "Address",
      updatedToast: "Profile updated successfully.",
    },
    orders: {
      searchPlaceholder: "Search orders or items…",
      filterLabel: "Filter",
      allStatuses: "All Orders",
      qtyLabel: "Qty",
      viewOrder: "View Order",
      writeReview: "Write A Review",
      cancelOrder: "Cancel Order",
      cancelBlockedHint: "Cannot cancel after shipping started",
      cancelDialogTitle: "Cancel this order?",
      cancelDialogDesc: "The reserved items will return immediately to UNeed stock.",
      confirmCancel: "Confirm Cancellation",
      canceledToast: "Order canceled and variant stock restored.",
      emptyTitle: "No orders found",
      emptyDesc: "Orders you place at UNeed will appear here.",
      statusLabels: {
        Pending: "Pending",
        Processing: "In Process",
        Shipping: "Shipping",
        Delivered: "Delivered",
        Canceled: "Canceled",
      },
      statusMessages: {
        Pending: "Your order is awaiting confirmation",
        Processing: "Your order is currently being prepared",
        Shipping: "Your order is on the way and cannot be canceled",
        Delivered: "Your order has been delivered",
        Canceled: "This order was canceled",
      },
    },
    addresses: {
      addNew: "Add New Address",
      defaultBadge: "Default",
      emptyTitle: "No saved addresses",
      emptyDesc: "Add your delivery address for faster checkout.",
      deletedToast: "Address removed.",
    },
    cards: {
      addNew: "Add New Card",
      brandLabel: "Card Network",
      cardLabel: "{brand} Card",
      emptyTitle: "No saved cards",
      emptyDesc: "Add a Mada, Visa, or Mastercard for quick checkout.",
      deletedToast: "Card removed.",
    },
    notifications: {
      markAllRead: "Mark all as read",
      unreadLabel: "New",
      emptyTitle: "No notifications yet",
      emptyDesc: "Order, delivery, and security updates will appear here.",
    },
    settings: {
      appearanceTitle: "Appearance",
      appearanceDesc: "UNeed uses the clean light editorial theme",
      appearanceLight: "Light",
      languageTitle: "Language",
      languageDesc: "Select your preferred interface language",
      twoFactorTitle: "Two-factor Authentication",
      twoFactorDesc: "Keep your account secure with 5-digit verification on login",
      pushTitle: "Push Notifications",
      pushDesc: "Receive push order and offer updates",
      desktopTitle: "Desktop Notification",
      desktopDesc: "Receive browser notifications for status updates",
      emailTitle: "Email Notifications",
      emailDesc: "Receive email confirmations and delivery updates",
      savedToast: "Settings updated.",
    },
  },
  admin: {
    guard: {
      accessDeniedTitle: "Admin Access Required",
      accessDeniedDesc: "Sign in with an Admin account to open the UNeed dashboard.",
      goToLogin: "Go to Sign In",
      backToStore: "Back to Storefront",
    },
    nav: {
      dashboardsGroup: "Dashboards",
      moreGroup: "More",
      overview: "Overview",
      orders: "Orders",
      inventory: "Inventory",
      transactions: "Transactions",
      shipping: "Shipping",
      users: "Users",
      help: "Help Center",
      settings: "Settings",
      storefront: "Storefront",
      logout: "Log Out",
      menuLabel: "Admin Navigation",
    },
    topbar: {
      searchPlaceholder: "Search orders, products, or users…",
      notificationsTitle: "Dashboard Alerts",
      noAlerts: "All queues are clear.",
      pendingOrdersAlert: "{count} orders awaiting confirmation",
      lowStockAlert: "{count} variants need restocking",
      viewOrders: "Review Orders",
      viewInventory: "Manage Stock",
      adminBadge: "Admin",
      searchOpenLabel: "Search dashboard",
      searchHint: "Search orders by reference or customer, products, or users…",
      ordersSection: "Orders",
      productsSection: "Products",
      usersSection: "Users",
      noSearchResults: "No matching records found.",
    },
    overview: {
      title: "Overview",
      subtitle: "Live storefront performance across non-canceled orders and catalog stock.",
      periodBadge: "Live Storefront",
      exportCsv: "Export CSV",
      exportedToast: "Dashboard report exported as CSV.",
      kpis: {
        totalRevenue: "Total Revenue",
        totalOrders: "Total Orders",
        unitsSold: "Units Sold",
        customers: "Customers",
        excludingCanceled: "All non-canceled orders",
        activeCountNote: "Pending through Delivered",
        registeredCountNote: "Registered UNeed accounts",
      },
      chartTitle: "Order Status & Sales Statistics",
      chartSubtitle: "Non-canceled revenue vs delivered completions",
      seriesTotalRevenue: "Active Revenue",
      seriesDeliveredRevenue: "Delivered Revenue",
      timeframeDaily: "Daily",
      timeframeWeekly: "Weekly",
      timeframeMonthly: "Monthly",
      regionalTitle: "Regional Sales",
      regionalSubtitle: "Saudi city order breakdown",
      ordersSuffix: "orders",
      topProductsTitle: "Top Selling Products",
      filterAllCategories: "All Categories",
      productIdCol: "Product ID",
      productCol: "Products",
      categoryCol: "Category",
      unitsCol: "Units Sold",
      statusCol: "Stock Status",
      revenueCol: "Revenue",
      emptySalesTitle: "No non-canceled sales recorded for this filter.",
    },
    inventory: {
      title: "Inventory Tracking",
      subtitle: "Monitor total stock and adjust per-(color, size) variant inventory live.",
      addProductCta: "Add Product",
      exportCsv: "Export",
      stockHistoryTitle: "Stock History",
      totalStockLabel: "Total Units Available",
      skuVariantsLabel: "active variant SKUs",
      topCategoriesTitle: "Top Categories",
      lowStockAlertsTitle: "Low Stock Alerts",
      criticalLabel: "Critical (Out):",
      lowLabel: "Low Stock:",
      belowSafeTitle: "Below Safe Quantity",
      restockNow: "Edit Stock",
      unitsSuffix: "units",
      searchPlaceholder: "Search product, brand, or ID…",
      filterAll: "All Products",
      expandVariants: "Expand variants",
      collapseVariants: "Collapse variants",
      productIdCol: "Product ID",
      productCol: "Products",
      categoryCol: "Category",
      stockCol: "Total Stock",
      statusCol: "Status",
      actionsCol: "Action",
      editStock: "Edit",
      variantsHeading: "Per-(Color, Size) Variants",
      colorCol: "Color",
      sizeCol: "Size",
      stockDialogTitle: "Update Variant Stock",
      stockDialogDesc: "Adjust available units per (color, size). Changes reflect immediately in storefront & checkout.",
      saveStock: "Save Stock",
      stockUpdatedToast: "Variant stock updated.",
      negativeStockError: "Stock cannot be negative (enter 0 or higher).",
      integerStockError: "Stock must be a whole number.",
      emptyTitle: "No products match your inventory filter.",
    },
    addProduct: {
      dialogTitle: "Add New Product",
      dialogDesc: "Upload product images, bilingual details, and per-(color, size) initial stock.",
      imagesLabel: "Product Images",
      uploadImagesCta: "Upload Images",
      uploadHint: "PNG/JPG files or pick from UNeed studio assets below.",
      presetImagesLabel: "Studio Preset Assets",
      brandLabel: "Brand",
      nameArLabel: "Product Name (Arabic)",
      nameEnLabel: "Product Name (English)",
      descArLabel: "Description (Arabic)",
      descEnLabel: "Description (English)",
      categoryLabel: "Category",
      subcategoryLabel: "Subcategory",
      priceLabel: "Price (SAR)",
      originalPriceLabel: "Original Price (SAR, optional)",
      tagsLabel: "Tags (comma separated)",
      tagsHint: "e.g. bestseller, summer, cotton",
      featuredLabel: "Feature on Home Bestsellers",
      dealLabel: "Include in Deals of the Month",
      variantMatrixLabel: "Color × Size Variant Stock Matrix",
      colorsLabel: "Colors",
      sizesLabel: "Sizes",
      customColorLabel: "Custom color name",
      addCustomColor: "Add Color",
      addVariantRow: "Add Variant Row",
      removeRow: "Remove",
      stockCol: "Initial Stock",
      saveProductCta: "Publish Product",
      createdToast: "Product published to UNeed catalog.",
      validationError: "Please fill in brand, bilingual names, descriptions, and valid price.",
      variantRequiredError: "Add at least one (color, size) variant row.",
      negativeStockError: "Initial stock cannot be negative.",
      priceInvalidError: "Price must be greater than 0.",
    },
    orders: {
      title: "Order Management",
      subtitle: "Review incoming orders, inspect line items, and control fulfillment status.",
      exportCsv: "Export as CSV",
      tabs: {
        active: "Active",
        all: "All Orders",
        Pending: "Pending",
        Processing: "Processing",
        Shipping: "Shipping",
        Delivered: "Delivered",
        Canceled: "Canceled",
      },
      searchPlaceholder: "Search order ref, customer, or product…",
      sortNewest: "Newest First",
      sortOldest: "Oldest First",
      sortHighest: "Highest Total",
      orderIdCol: "Order ID",
      customerCol: "Customer Name",
      itemsCol: "Items",
      dateCol: "Date",
      paymentCol: "Payment",
      totalCol: "Total",
      statusCol: "Status",
      actionCol: "Action",
      viewManage: "Manage",
      moreItemsSuffix: "more",
      modalTitle: "Order Details",
      customerInfoHeading: "Customer Details",
      deliveryAddressHeading: "Saudi Delivery Address",
      paymentHeading: "Payment",
      lineItemsHeading: "Order Items",
      unitPriceCol: "Unit Price",
      qtyCol: "Qty",
      lineTotalCol: "Line Total",
      rejectionReasonLabel: "Cancellation / Rejection Reason (optional)",
      rejectionPlaceholder: "Reason shown on order record…",
      acceptOrder: "Accept Order",
      rejectOrder: "Reject & Restore Stock",
      markShipping: "Start Shipping",
      markDelivered: "Mark Delivered",
      cancelOrder: "Cancel Order",
      cancelBlockedNotice: "Cancellation is locked once shipping has started or order is delivered.",
      statusUpdatedToast: "Order status updated.",
      rejectedToast: "Order canceled and variant stock restored.",
      emptyTitle: "No orders in this view",
      emptyDesc: "Try switching status tabs or clearing your search query.",
    },
    users: {
      title: "User Management",
      subtitle: "Inspect customer order history, update account roles, and manage access.",
      totalUsers: "Total Accounts",
      adminUsers: "Admins",
      restrictedUsers: "Restricted",
      tabs: {
        all: "All Users",
        User: "Users",
        Admin: "Admins",
        Restricted: "Restricted",
      },
      searchPlaceholder: "Search by name, email, or phone…",
      userCol: "User",
      emailCol: "Email",
      phoneCol: "Phone",
      roleCol: "Role",
      statusCol: "Access",
      ordersCol: "Orders",
      spentCol: "Total Spent",
      actionCol: "Action",
      viewDetails: "Manage",
      roleUser: "User",
      roleAdmin: "Admin",
      activeBadge: "Active",
      restrictedBadge: "Restricted",
      modalTitle: "User Account Controls",
      profileSummary: "Account Profile",
      joinedLabel: "Joined",
      orderSummary: "Order History Summary",
      ordersCountLabel: "Active Orders",
      totalSpentLabel: "Total Spent",
      recentOrdersLabel: "Recent Orders",
      noUserOrders: "No orders placed by this account yet.",
      roleControlLabel: "Account Role",
      accessControlLabel: "Account Access",
      restrictAccount: "Restrict Access",
      restoreAccount: "Restore Access",
      selfProtectionNotice: "You cannot demote or restrict your own active Admin account.",
      roleUpdatedToast: "User role updated.",
      accessUpdatedToast: "Account access updated.",
      emptyTitle: "No matching accounts found.",
    },
    transactions: {
      title: "Transactions",
      subtitle: "Payment ledger derived from storefront orders and checkout authorizations.",
      settledPayments: "Settled Payments",
      pendingCod: "Pending / COD",
      refundedCanceled: "Canceled / Voided",
      filterAllMethods: "All Payment Methods",
      txnIdCol: "Transaction ID",
      orderRefCol: "Order Ref",
      customerCol: "Customer",
      methodCol: "Payment Method",
      dateCol: "Date",
      amountCol: "Amount",
      statusCol: "Status",
      statusPaid: "Settled",
      statusPendingCod: "Pending COD",
      statusRefunded: "Voided",
      emptyTitle: "No transactions match the selected filter.",
    },
    shipping: {
      title: "Shipping",
      subtitle: "Track outbound deliveries across Riyadh, Jeddah, Dammam, and Makkah.",
      readyToShip: "Ready to Dispatch",
      inTransit: "In Transit",
      deliveredCount: "Delivered",
      shipmentsSuffix: "shipments",
      readyShort: "ready",
      transitShort: "in transit",
      deliveredShort: "delivered",
      activeQueueTotalLabel: "Tracked Fulfillment Orders",
      regionalHubsTitle: "Saudi Regional Destinations",
      deliveryRulesTitle: "Store Delivery Policy",
      standardFeeLabel: "Standard Delivery Fee",
      freeThresholdLabel: "Free Shipping Threshold",
      dispatchAction: "Dispatch",
      deliverAction: "Confirm Delivery",
      updatedToast: "Shipment status updated.",
      orderCol: "Order Ref",
      customerCol: "Recipient",
      destinationCol: "Destination",
      statusCol: "Status",
      actionCol: "Action",
      emptyTitle: "No shipments in queue.",
    },
    settings: {
      title: "Admin Settings",
      subtitle: "Store configuration overview and your active Admin account preferences.",
      storeProfileTitle: "Storefront Configuration",
      storeNameLabel: "Store Name",
      supportEmailLabel: "Support Email",
      currencyLabel: "Currency",
      deliveryFeeLabel: "Standard Delivery Fee",
      freeThresholdLabel: "Free Shipping Threshold",
      promoCodesTitle: "Active Promo Codes",
      adminPrefsTitle: "Admin Preferences",
      languageTitle: "Interface Language",
      languageDesc: "Switch live between Saudi Arabic (RTL) and English (LTR)",
      twoFactorTitle: "Two-Factor Verification (2FA)",
      twoFactorDesc: "Require 5-digit OTP verification on Admin login",
      emailAlertsTitle: "Order Alert Emails",
      emailAlertsDesc: "Receive notifications for new orders and low stock",
      savedToast: "Admin settings updated.",
    },
    help: {
      title: "Help Center",
      subtitle: "Operational guides for managing UNeed inventory, orders, and access.",
      searchPlaceholder: "Search operational guides…",
      supportTitle: "UNeed Operations Support",
      supportDesc: "Reach our Riyadh operations desk for catalog, courier, or billing assistance.",
      emailLabel: "Support Email",
      phoneLabel: "Operations Phone",
      hoursLabel: "Support Hours",
      hoursValue: "Sun–Thu · 9:00 AM – 6:00 PM AST",
      guidesTitle: "Dashboard Guides & Rules",
      guides: [
        {
          id: "guide-stock",
          title: "Per-(Color, Size) Variant Stock (FR12)",
          summary: "Update exact stock quantities per color and size inside Inventory. Values below 0 are blocked, and changes immediately update product availability on the Storefront and Checkout.",
        },
        {
          id: "guide-add",
          title: "Adding Bilingual Products (FR13)",
          summary: "Use Add Product in Inventory to upload studio or custom images, define Arabic and English names/descriptions, and enter initial stock for every (color, size) variant.",
        },
        {
          id: "guide-orders",
          title: "Order Fulfillment & Pre-Shipping Cancellation (FR14)",
          summary: "Pending orders can be accepted to Processing or rejected (which cancels the order and restores variant stock). Once an order enters Shipping or Delivered, cancellation is permanently locked.",
        },
        {
          id: "guide-users",
          title: "Role & Access Governance (FR15)",
          summary: "Promote customers to Admin or restrict problematic accounts from Users. Self-protection prevents the currently logged-in Admin from demoting or restricting themselves.",
        },
      ],
    },
  },
};
