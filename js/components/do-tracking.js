(function registerDoTrackingFactory(windowObject) {
    var registry = windowObject.BahanAjarComponents = windowObject.BahanAjarComponents || {};

    registry.registerDoTracking = function registerDoTracking(template) {
        Vue.component("do-tracking", {
            template: template,
            props: {
                data: {
                    type: Array,
                    default: function defaultData() {
                        return [];
                    }
                },
                orders: {
                    type: Array,
                    default: function defaultOrders() {
                        return [];
                    }
                },
                packages: {
                    type: Array,
                    default: function defaultPackages() {
                        return [];
                    }
                }
            },
            data: function dataFactory() {
                return {
                    searchText: "",
                    committedSearch: "",
                    hasSearched: false,
                    selectedOrderId: "",
                    progressForm: {
                        nomorDO: "",
                        keterangan: ""
                    },
                    progressErrors: {}
                };
            },
            computed: {
                sourceOrders: function sourceOrders() {
                    if (this.orders.length) {
                        return this.orders;
                    }

                    return this.data;
                },
                displayedOrders: function displayedOrders() {
                    var query = this.committedSearch.toLowerCase();
                    var ordered = this.sourceOrders.slice().sort(function sortOrders(a, b) {
                        return b.nomorDO.localeCompare(a.nomorDO);
                    });

                    if (!query) {
                        return ordered;
                    }

                    return ordered.filter(function filterOrders(order) {
                        return order.nomorDO.toLowerCase().indexOf(query) !== -1 ||
                            order.nim.toLowerCase().indexOf(query) !== -1;
                    });
                },
                selectedOrder: function selectedOrder() {
                    if (!this.displayedOrders.length) {
                        return null;
                    }

                    return this.sourceOrders.find(function findOrder(item) {
                        return item.nomorDO === this.selectedOrderId;
                    }, this) || this.displayedOrders[0];
                }
            },
            watch: {
                searchText: function handleSearchTextChange(newValue) {
                    if (!newValue.trim()) {
                        this.committedSearch = "";
                        this.hasSearched = false;
                    }
                },
                selectedOrderId: function handleSelectedOrderChange(newValue) {
                    this.progressForm.nomorDO = newValue || "";
                },
                displayedOrders: {
                    immediate: true,
                    handler: function handleDisplayedOrdersChange(list) {
                        if (!list.length) {
                            this.selectedOrderId = "";
                            this.progressForm.nomorDO = "";
                            return;
                        }

                        if (!this.selectedOrderId || !list.some(function hasOrder(item) {
                            return item.nomorDO === this.selectedOrderId;
                        }, this)) {
                            this.selectedOrderId = list[0].nomorDO;
                        }
                    }
                }
            },
            methods: {
                submitSearch: function submitSearch() {
                    this.committedSearch = this.searchText.trim();
                    this.hasSearched = true;
                },
                clearSearch: function clearSearch() {
                    this.searchText = "";
                    this.committedSearch = "";
                    this.hasSearched = false;
                },
                pickOrder: function pickOrder(nomorDO) {
                    this.selectedOrderId = nomorDO;
                },
                packageLabel: function packageLabel(paketKode) {
                    var selectedPackage = this.packages.find(function findPackage(item) {
                        return item.kode === paketKode;
                    });

                    return selectedPackage ? selectedPackage.kode + " · " + selectedPackage.nama : paketKode;
                },
                packageItems: function packageItems(paketKode) {
                    var selectedPackage = this.packages.find(function findPackage(item) {
                        return item.kode === paketKode;
                    });

                    return selectedPackage ? selectedPackage.isi : [];
                },
                deliveryTone: function deliveryTone(status) {
                    if (status === "Terkirim") {
                        return "shipment-done";
                    }

                    if (status === "Diproses Gudang") {
                        return "shipment-process";
                    }

                    return "shipment-ready";
                },
                validateProgress: function validateProgress() {
                    var errors = {};

                    if (!this.progressForm.nomorDO) {
                        errors.nomorDO = "Pilih delivery order terlebih dahulu.";
                    }

                    if (!this.progressForm.keterangan.trim()) {
                        errors.keterangan = "Keterangan progress wajib diisi.";
                    }

                    this.progressErrors = errors;
                    return !Object.keys(errors).length;
                },
                submitProgress: function submitProgress() {
                    if (!this.validateProgress()) {
                        return;
                    }

                    this.$emit("add-progress", {
                        nomorDO: this.progressForm.nomorDO,
                        keterangan: this.progressForm.keterangan.trim()
                    });
                    this.progressForm.keterangan = "";
                    this.progressErrors = {};
                }
            }
        });
    };
})(window);
