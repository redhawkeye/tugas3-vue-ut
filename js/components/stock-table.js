(function registerStockTableFactory(windowObject) {
    var registry = windowObject.BahanAjarComponents = windowObject.BahanAjarComponents || {};

    registry.registerStockTable = function registerStockTable(template) {
        Vue.component("ba-stock-table", {
            template: template,
            props: {
                items: {
                    type: Array,
                    default: function defaultItems() {
                        return [];
                    }
                },
                upbjjList: {
                    type: Array,
                    default: function defaultUpbjjList() {
                        return [];
                    }
                },
                kategoriList: {
                    type: Array,
                    default: function defaultKategoriList() {
                        return [];
                    }
                }
            },
            data: function dataFactory() {
                return {
                    localFilters: {
                        upbjj: "",
                        kategori: "",
                        alertMode: "all",
                        sortBy: "judul-asc"
                    },
                    editorMode: "create",
                    editorValue: {
                        id: "",
                        kode: "",
                        judul: "",
                        kategori: "",
                        upbjj: "",
                        lokasiRak: "",
                        harga: "",
                        qty: "",
                        safety: "",
                        catatanHTML: ""
                    }
                };
            },
            computed: {
                availableCategories: function availableCategories() {
                    var self = this;

                    if (!this.localFilters.upbjj) {
                        return [];
                    }

                    return this.kategoriList.filter(function filterCategory(category) {
                        return self.items.some(function hasCategory(item) {
                            return item.upbjj === self.localFilters.upbjj && item.kategori === category;
                        });
                    });
                },
                filteredStocks: function filteredStocks() {
                    var self = this;
                    var filtered = this.items.filter(function applyFilters(item) {
                        if (self.localFilters.upbjj && item.upbjj !== self.localFilters.upbjj) {
                            return false;
                        }

                        if (self.localFilters.kategori && item.kategori !== self.localFilters.kategori) {
                            return false;
                        }

                        if (self.localFilters.alertMode === "reorder" && ApiService.toNumber(item.qty) >= ApiService.toNumber(item.safety)) {
                            return false;
                        }

                        if (self.localFilters.alertMode === "empty" && ApiService.toNumber(item.qty) !== 0) {
                            return false;
                        }

                        return true;
                    }).slice();

                    return filtered.sort(this.sortResolver(this.localFilters.sortBy));
                },
                summaryInfo: function summaryInfo() {
                    var info = {
                        aman: 0,
                        menipis: 0,
                        kosong: 0
                    };

                    this.filteredStocks.forEach(function countStatus(item) {
                        var status = ApiService.getStockStatus(item);
                        if (status === "Aman") {
                            info.aman += 1;
                        } else if (status === "Menipis") {
                            info.menipis += 1;
                        } else {
                            info.kosong += 1;
                        }
                    });

                    return info;
                }
            },
            watch: {
                "localFilters.upbjj": function handleUpbjjChange(newValue) {
                    if (!newValue) {
                        this.localFilters.kategori = "";
                        return;
                    }

                    if (this.availableCategories.indexOf(this.localFilters.kategori) === -1) {
                        this.localFilters.kategori = "";
                    }
                }
            },
            methods: {
                sortResolver: function sortResolver(sortKey) {
                    switch (sortKey) {
                    case "judul-desc":
                        return function compareTitleDesc(a, b) {
                            return b.judul.localeCompare(a.judul);
                        };
                    case "qty-asc":
                        return function compareQtyAsc(a, b) {
                            return a.qty - b.qty;
                        };
                    case "qty-desc":
                        return function compareQtyDesc(a, b) {
                            return b.qty - a.qty;
                        };
                    case "harga-asc":
                        return function compareHargaAsc(a, b) {
                            return a.harga - b.harga;
                        };
                    case "harga-desc":
                        return function compareHargaDesc(a, b) {
                            return b.harga - a.harga;
                        };
                    default:
                        return function compareTitleAsc(a, b) {
                            return a.judul.localeCompare(b.judul);
                        };
                    }
                },
                blankStockFromContext: function blankStockFromContext() {
                    return {
                        id: "",
                        kode: "",
                        judul: "",
                        kategori: this.localFilters.kategori || this.kategoriList[0] || "",
                        upbjj: this.localFilters.upbjj || this.upbjjList[0] || "",
                        lokasiRak: "",
                        harga: "",
                        qty: "",
                        safety: "",
                        catatanHTML: ""
                    };
                },
                resolveStatus: function resolveStatus(item) {
                    return ApiService.getStockStatus(item);
                },
                resetFilters: function resetFilters() {
                    this.localFilters = {
                        upbjj: "",
                        kategori: "",
                        alertMode: "all",
                        sortBy: "judul-asc"
                    };
                },
                openCreateForm: function openCreateForm() {
                    this.editorMode = "create";
                    this.editorValue = this.blankStockFromContext();
                },
                openEditForm: function openEditForm(item) {
                    this.editorMode = "edit";
                    this.editorValue = ApiService.clone(item);
                },
                handleSubmitStock: function handleSubmitStock(payload) {
                    if (this.editorMode === "edit") {
                        this.$emit("update-stock", payload);
                    } else {
                        this.$emit("create-stock", payload);
                    }

                    this.openCreateForm();
                },
                cancelEdit: function cancelEdit() {
                    this.openCreateForm();
                },
                requestDelete: function requestDelete(item) {
                    this.$emit("delete-request", item);
                }
            },
            mounted: function mounted() {
                this.openCreateForm();
            }
        });
    };
})(window);
