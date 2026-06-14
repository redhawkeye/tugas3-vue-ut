(function bootstrapApplication(windowObject) {
    var mountNode = document.getElementById("app");
    var templateIds = {
        appModal: "tpl-modal",
        statusBadge: "tpl-badge",
        stockForm: "tpl-stock-form",
        stockTable: "tpl-stock",
        orderForm: "tpl-order",
        doTracking: "tpl-tracking"
    };
    var templateFiles = {
        appModal: "./templates/app-modal.html",
        statusBadge: "./templates/status-badge.html",
        stockForm: "./templates/stock-form.html",
        stockTable: "./templates/stock-table.html",
        orderForm: "./templates/order-form.html",
        doTracking: "./templates/do-tracking.html"
    };

    Vue.config.productionTip = false;

    Vue.filter("currencyIdr", function currencyIdrFilter(value) {
        return ApiService.formatCurrency(value);
    });

    Vue.filter("unitBuah", function unitBuahFilter(value) {
        return ApiService.formatUnit(value, "buah");
    });

    Vue.filter("longDate", function longDateFilter(value) {
        return ApiService.formatDateLong(value);
    });

    Vue.filter("dateTimeLocal", function dateTimeLocalFilter(value) {
        return ApiService.formatDateTime(value);
    });

    Vue.filter("uppercase", function uppercaseFilter(value) {
        return String(value || "").toUpperCase();
    });

    function setBootError(message) {
        mountNode.innerHTML = '<div class="boot-panel error">' + message + "</div>";
    }

    function unwrapFetchedTemplate(source, templateId) {
        var container = document.createElement("div");
        container.innerHTML = String(source || "").trim();

        var templateNode = container.querySelector('template[id="' + templateId + '"]');

        if (!templateNode) {
            return String(source || "").trim();
        }

        return templateNode.innerHTML.trim();
    }

    function normalizeFetchedTemplates(templateMap) {
        return Object.keys(templateMap).reduce(function normalize(accumulator, key) {
            accumulator[key] = unwrapFetchedTemplate(templateMap[key], templateIds[key]);
            return accumulator;
        }, {});
    }

    Promise.all([
        ApiService.fetchJson("./data/dataBahanAjar.json"),
        ApiService.loadTemplates(templateFiles)
    ]).then(function handleBootstrap(payload) {
        var rawData = payload[0];
        var templates = normalizeFetchedTemplates(payload[1]);
        var normalizedData = ApiService.normalizeData(rawData);
        var registry = windowObject.BahanAjarComponents || {};

        registry.registerAppModal(templates.appModal);
        registry.registerStatusBadge(templates.statusBadge);
        registry.registerStockForm(templates.stockForm);
        registry.registerStockTable(templates.stockTable);
        registry.registerOrderForm(templates.orderForm);
        registry.registerDoTracking(templates.doTracking);

        new Vue({
            el: "#app",
            data: function dataFactory() {
                return {
                    tab: "stok",
                    state: {
                        stok: normalizedData.stok,
                        tracking: normalizedData.tracking,
                        upbjjList: normalizedData.upbjjList,
                        kategoriList: normalizedData.kategoriList,
                        pengirimanList: normalizedData.pengirimanList,
                        paket: normalizedData.paket
                    },
                    modalState: {
                        open: false,
                        title: "",
                        message: "",
                        confirmText: "",
                        tone: "danger",
                        action: "",
                        payload: null
                    }
                };
            },
            watch: {
                tab: {
                    immediate: true,
                    handler: function handleTabChange(newTab) {
                        var titleMap = {
                            stok: "Stok Bahan Ajar",
                            tracking: "Tracking Delivery Order",
                            order: "Pemesanan Bahan Ajar"
                        };

                        document.title = (titleMap[newTab] || "Tugas Praktik 3 STSI4209") + " | Tugas Praktik 3 STSI4209";
                    }
                }
            },
            computed: {
                summaryCards: function summaryCards() {
                    var safeCount = 0;
                    var warningCount = 0;
                    var emptyCount = 0;

                    this.state.stok.forEach(function countStatus(item) {
                        var status = ApiService.getStockStatus(item);
                        if (status === "Aman") {
                            safeCount += 1;
                        } else if (status === "Menipis") {
                            warningCount += 1;
                        } else {
                            emptyCount += 1;
                        }
                    });

                    return [
                        {
                            label: "Stok Aman",
                            value: safeCount,
                            caption: "Bahan ajar berada di atas atau sama dengan safety stock.",
                            tone: "success"
                        },
                        {
                            label: "Stok Menipis",
                            value: warningCount,
                            caption: "Perlu prioritas pemantauan sebelum masuk daftar kosong.",
                            tone: "warning"
                        },
                        {
                            label: "Stok Kosong",
                            value: emptyCount,
                            caption: "Perlu reorder secepatnya untuk menjaga distribusi.",
                            tone: "danger"
                        },
                        {
                            label: "Delivery Order",
                            value: this.state.tracking.length,
                            caption: "Data tracking aktif yang dapat dicari dengan nomor DO atau NIM.",
                            tone: "accent"
                        }
                    ];
                }
            },
            methods: {
                handleCreateStock: function handleCreateStock(stockPayload) {
                    var normalized = ApiService.normalizeStockItem(stockPayload, this.state.stok.length);
                    this.state.stok.unshift(normalized);
                },
                handleUpdateStock: function handleUpdateStock(stockPayload) {
                    var index = this.state.stok.findIndex(function findStock(item) {
                        return item.id === stockPayload.id;
                    });

                    if (index === -1) {
                        return;
                    }

                    this.$set(this.state.stok, index, ApiService.normalizeStockItem(stockPayload, index));
                },
                requestDeleteStock: function requestDeleteStock(stockPayload) {
                    this.modalState = {
                        open: true,
                        title: "Hapus data bahan ajar?",
                        message: stockPayload.kode + " · " + stockPayload.judul + " akan dihapus dari daftar stok bahan ajar.",
                        confirmText: "Hapus Data",
                        tone: "danger",
                        action: "delete-stock",
                        payload: stockPayload.id
                    };
                },
                closeModal: function closeModal() {
                    this.modalState.open = false;
                    this.modalState.action = "";
                    this.modalState.payload = null;
                },
                confirmModal: function confirmModal() {
                    if (this.modalState.action === "delete-stock") {
                        var index = this.state.stok.findIndex(function findStock(item) {
                            return item.id === this.modalState.payload;
                        }, this);

                        if (index !== -1) {
                            this.state.stok.splice(index, 1);
                        }
                    }

                    this.closeModal();
                },
                handleNewDO: function handleNewDO(orderPayload) {
                    this.state.tracking.unshift(ApiService.normalizeTrackingOrder(orderPayload, this.state.tracking.length));
                    this.tab = "tracking";
                },
                handleAddProgress: function handleAddProgress(progressPayload) {
                    var index = this.state.tracking.findIndex(function findOrder(order) {
                        return order.nomorDO === progressPayload.nomorDO;
                    });

                    if (index === -1) {
                        return;
                    }

                    var updatedOrder = ApiService.clone(this.state.tracking[index]);
                    var newProgress = {
                        waktu: ApiService.timestampNow(),
                        keterangan: progressPayload.keterangan
                    };

                    updatedOrder.perjalanan.unshift(newProgress);
                    updatedOrder.status = ApiService.deriveOrderStatus(progressPayload.keterangan, updatedOrder.status);

                    this.$set(this.state.tracking, index, ApiService.normalizeTrackingOrder(updatedOrder, index));
                    this.tab = "tracking";
                }
            }
        });
    }).catch(function handleError(error) {
        setBootError(error && error.message ? error.message : "Aplikasi gagal dijalankan.");
    });
})(window);
