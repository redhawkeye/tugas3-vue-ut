(function registerStockFormFactory(windowObject) {
    var registry = windowObject.BahanAjarComponents = windowObject.BahanAjarComponents || {};

    registry.registerStockForm = function registerStockForm(template) {
        Vue.component("stock-form", {
            template: template,
            props: {
                value: {
                    type: Object,
                    default: null
                },
                mode: {
                    type: String,
                    default: "create"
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
                    localStock: this.makeBlank(),
                    validationErrors: {}
                };
            },
            computed: {
                formTitle: function formTitle() {
                    return this.mode === "edit" ? "Perbarui Stok Bahan Ajar" : "Tambah Bahan Ajar Baru";
                },
                submitLabel: function submitLabel() {
                    return this.mode === "edit" ? "Update Data" : "Simpan Data";
                },
                previewStatus: function previewStatus() {
                    return ApiService.getStockStatus(this.localStock);
                },
                hasErrors: function hasErrors() {
                    return Object.keys(this.validationErrors).length > 0;
                }
            },
            watch: {
                value: {
                    immediate: true,
                    deep: true,
                    handler: function handleValueChange(newValue) {
                        this.hydrate(newValue || this.makeBlank());
                    }
                },
                mode: function handleModeChange(newMode) {
                    if (newMode === "create" && !this.value) {
                        this.hydrate(this.makeBlank());
                    }
                },
                "localStock.kode": function handleKodeInput(newValue) {
                    if (String(newValue || "").trim() && this.validationErrors.kode) {
                        this.$delete(this.validationErrors, "kode");
                    }
                },
                "localStock.judul": function handleJudulInput(newValue) {
                    if (String(newValue || "").trim() && this.validationErrors.judul) {
                        this.$delete(this.validationErrors, "judul");
                    }
                },
                "localStock.qty": function handleQtyInput(newValue) {
                    if (ApiService.toNumber(newValue) >= 0 && this.validationErrors.qty) {
                        this.$delete(this.validationErrors, "qty");
                    }
                },
                "localStock.safety": function handleSafetyInput(newValue) {
                    if (ApiService.toNumber(newValue) >= 0 && this.validationErrors.safety) {
                        this.$delete(this.validationErrors, "safety");
                    }
                }
            },
            methods: {
                makeBlank: function makeBlank() {
                    return {
                        id: "",
                        kode: "",
                        judul: "",
                        kategori: this.kategoriList[0] || "",
                        upbjj: this.upbjjList[0] || "",
                        lokasiRak: "",
                        harga: "",
                        qty: "",
                        safety: "",
                        catatanHTML: ""
                    };
                },
                hydrate: function hydrate(source) {
                    this.localStock = {
                        id: source.id || "",
                        kode: source.kode || "",
                        judul: source.judul || "",
                        kategori: source.kategori || this.kategoriList[0] || "",
                        upbjj: source.upbjj || this.upbjjList[0] || "",
                        lokasiRak: source.lokasiRak || "",
                        harga: source.harga === 0 || source.harga ? String(source.harga) : "",
                        qty: source.qty === 0 || source.qty ? String(source.qty) : "",
                        safety: source.safety === 0 || source.safety ? String(source.safety) : "",
                        catatanHTML: source.catatanHTML || ""
                    };
                    this.validationErrors = {};
                },
                validate: function validate() {
                    var errors = {};

                    if (!this.localStock.kode.trim()) {
                        errors.kode = "Kode mata kuliah wajib diisi.";
                    }

                    if (!this.localStock.judul.trim()) {
                        errors.judul = "Nama mata kuliah wajib diisi.";
                    }

                    if (!this.localStock.kategori) {
                        errors.kategori = "Kategori mata kuliah wajib dipilih.";
                    }

                    if (!this.localStock.upbjj) {
                        errors.upbjj = "UT-daerah wajib dipilih.";
                    }

                    if (!this.localStock.lokasiRak.trim()) {
                        errors.lokasiRak = "Lokasi rak wajib diisi.";
                    }

                    if (ApiService.toNumber(this.localStock.harga) <= 0) {
                        errors.harga = "Harga harus lebih dari 0.";
                    }

                    if (ApiService.toNumber(this.localStock.qty) < 0) {
                        errors.qty = "Jumlah stok tidak boleh negatif.";
                    }

                    if (ApiService.toNumber(this.localStock.safety) < 0) {
                        errors.safety = "Safety stock tidak boleh negatif.";
                    }

                    this.validationErrors = errors;
                    return !Object.keys(errors).length;
                },
                submitForm: function submitForm() {
                    if (!this.validate()) {
                        return;
                    }

                    this.$emit("submit-stock", {
                        id: this.localStock.id || [this.localStock.kode, this.localStock.upbjj, Date.now()].join("-"),
                        kode: this.localStock.kode.trim(),
                        judul: this.localStock.judul.trim(),
                        kategori: this.localStock.kategori,
                        upbjj: this.localStock.upbjj,
                        lokasiRak: this.localStock.lokasiRak.trim(),
                        harga: ApiService.toNumber(this.localStock.harga),
                        qty: ApiService.toNumber(this.localStock.qty),
                        safety: ApiService.toNumber(this.localStock.safety),
                        catatanHTML: this.localStock.catatanHTML.trim()
                    });
                },
                cancelForm: function cancelForm() {
                    this.$emit("cancel");
                }
            }
        });
    };
})(window);
