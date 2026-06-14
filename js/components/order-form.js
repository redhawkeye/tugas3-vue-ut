(function registerOrderFormFactory(windowObject) {
    var registry = windowObject.BahanAjarComponents = windowObject.BahanAjarComponents || {};

    registry.registerOrderForm = function registerOrderForm(template) {
        Vue.component("order-form", {
            template: template,
            props: {
                paket: {
                    type: Array,
                    default: function defaultPaket() {
                        return [];
                    }
                },
                packages: {
                    type: Array,
                    default: function defaultPackages() {
                        return [];
                    }
                },
                ekspedisi: {
                    type: Array,
                    default: function defaultEkspedisi() {
                        return [];
                    }
                },
                shippingOptions: {
                    type: Array,
                    default: function defaultShippingOptions() {
                        return [];
                    }
                },
                upbjjList: {
                    type: Array,
                    default: function defaultUpbjjList() {
                        return [];
                    }
                },
                orders: {
                    type: Array,
                    default: function defaultOrders() {
                        return [];
                    }
                }
            },
            data: function dataFactory() {
                return {
                    localOrder: this.makeBlank(),
                    displayNumber: "",
                    validationErrors: {}
                };
            },
            computed: {
                availablePackages: function availablePackages() {
                    if (this.packages.length) {
                        return this.packages;
                    }

                    return this.paket;
                },
                availableShippingOptions: function availableShippingOptions() {
                    if (this.shippingOptions.length) {
                        return this.shippingOptions;
                    }

                    return this.ekspedisi;
                },
                selectedPackage: function selectedPackage() {
                    return this.availablePackages.find(function findPackage(item) {
                        return item.kode === this.localOrder.paketKode;
                    }, this) || null;
                },
                selectedShippingName: function selectedShippingName() {
                    var selectedShipping = this.availableShippingOptions.find(function findShipping(item) {
                        return item.kode === this.localOrder.ekspedisiKode;
                    }, this);

                    return selectedShipping ? selectedShipping.nama : "";
                },
                hasErrors: function hasErrors() {
                    return Object.keys(this.validationErrors).length > 0;
                }
            },
            watch: {
                orders: {
                    immediate: true,
                    deep: true,
                    handler: function handleOrdersChange() {
                        this.displayNumber = ApiService.generateNextDoNumber(this.orders);
                    }
                },
                "localOrder.nim": function handleNimInput(newValue) {
                    var digitsOnly = String(newValue || "").replace(/\D+/g, "");

                    if (digitsOnly !== newValue) {
                        this.localOrder.nim = digitsOnly;
                        return;
                    }

                    if (digitsOnly.length >= 8 && this.validationErrors.nim) {
                        this.$delete(this.validationErrors, "nim");
                    }
                },
                "localOrder.nama": function handleNamaInput(newValue) {
                    if (String(newValue || "").trim() && this.validationErrors.nama) {
                        this.$delete(this.validationErrors, "nama");
                    }
                },
                "localOrder.paketKode": function handlePackageChange() {
                    this.localOrder.total = this.selectedPackage ? this.selectedPackage.harga : 0;

                    if (this.localOrder.paketKode && this.validationErrors.paket) {
                        this.$delete(this.validationErrors, "paket");
                    }
                },
                "localOrder.ekspedisiKode": function handleShippingChange(newValue) {
                    if (newValue && this.validationErrors.ekspedisi) {
                        this.$delete(this.validationErrors, "ekspedisi");
                    }
                },
                "localOrder.upbjj": function handleUpbjjChange(newValue) {
                    if (newValue && this.validationErrors.upbjj) {
                        this.$delete(this.validationErrors, "upbjj");
                    }
                },
                "localOrder.tanggalKirim": function handleDeliveryDateChange(newValue) {
                    if (newValue && this.validationErrors.tanggalKirim) {
                        this.$delete(this.validationErrors, "tanggalKirim");
                    }
                }
            },
            methods: {
                makeBlank: function makeBlank() {
                    var shippingList = this.shippingOptions.length ? this.shippingOptions : this.ekspedisi;

                    return {
                        nim: "",
                        nama: "",
                        upbjj: this.upbjjList[0] || "",
                        ekspedisiKode: shippingList[0] ? shippingList[0].kode : "",
                        paketKode: "",
                        tanggalKirim: ApiService.todayInputValue(),
                        total: 0
                    };
                },
                resetForm: function resetForm() {
                    this.localOrder = this.makeBlank();
                    this.validationErrors = {};
                },
                validate: function validate() {
                    var errors = {};

                    if (!/^\d{8,}$/.test(this.localOrder.nim)) {
                        errors.nim = "NIM harus berupa angka minimal 8 digit.";
                    }

                    if (!this.localOrder.nama.trim()) {
                        errors.nama = "Nama mahasiswa wajib diisi.";
                    }

                    if (!this.localOrder.upbjj) {
                        errors.upbjj = "UPBJJ tujuan wajib dipilih.";
                    }

                    if (!this.localOrder.ekspedisiKode) {
                        errors.ekspedisi = "Ekspedisi wajib dipilih.";
                    }

                    if (!this.localOrder.paketKode) {
                        errors.paket = "Paket bahan ajar wajib dipilih.";
                    }

                    if (!this.localOrder.tanggalKirim) {
                        errors.tanggalKirim = "Tanggal kirim wajib diisi.";
                    }

                    this.validationErrors = errors;
                    return !Object.keys(errors).length;
                },
                submitForm: function submitForm() {
                    var payload;

                    if (!this.validate()) {
                        return;
                    }

                    payload = {
                        nomorDO: this.displayNumber,
                        nim: this.localOrder.nim.trim(),
                        nama: this.localOrder.nama.trim(),
                        upbjj: this.localOrder.upbjj,
                        ekspedisi: this.selectedShippingName,
                        tanggalKirim: this.localOrder.tanggalKirim,
                        paketKode: this.localOrder.paketKode,
                        total: this.selectedPackage ? this.selectedPackage.harga : 0,
                        status: "Diproses Gudang",
                        perjalanan: [
                            {
                                waktu: ApiService.timestampNow(),
                                keterangan: "Delivery order dibuat dan menunggu proses gudang."
                            }
                        ]
                    };

                    this.$emit("created", payload);
                    this.$emit("create-order", payload);
                    this.resetForm();
                }
            }
        });
    };
})(window);
