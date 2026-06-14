(function attachApiService(windowObject) {
    function fetchJson(url) {
        return fetch(url).then(function handleResponse(response) {
            if (!response.ok) {
                throw new Error("Gagal memuat data JSON.");
            }

            return response.json();
        });
    }

    function fetchText(url) {
        return fetch(url).then(function handleResponse(response) {
            if (!response.ok) {
                throw new Error("Gagal memuat template komponen.");
            }

            return response.text();
        });
    }

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    function toNumber(value) {
        var parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : 0;
    }

    function stripHtml(value) {
        return String(value || "")
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    }

    function todayInputValue() {
        var now = new Date();
        var month = String(now.getMonth() + 1).padStart(2, "0");
        var date = String(now.getDate()).padStart(2, "0");
        return now.getFullYear() + "-" + month + "-" + date;
    }

    function timestampNow() {
        var now = new Date();
        var month = String(now.getMonth() + 1).padStart(2, "0");
        var date = String(now.getDate()).padStart(2, "0");
        var hours = String(now.getHours()).padStart(2, "0");
        var minutes = String(now.getMinutes()).padStart(2, "0");
        var seconds = String(now.getSeconds()).padStart(2, "0");
        return [
            now.getFullYear() + "-" + month + "-" + date,
            hours + ":" + minutes + ":" + seconds
        ].join(" ");
    }

    function normalizeDateInput(value) {
        if (!value) {
            return todayInputValue();
        }

        if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return value;
        }

        var parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) {
            return todayInputValue();
        }

        var month = String(parsed.getMonth() + 1).padStart(2, "0");
        var date = String(parsed.getDate()).padStart(2, "0");
        return parsed.getFullYear() + "-" + month + "-" + date;
    }

    function parseDate(value) {
        if (!value) {
            return null;
        }

        if (value instanceof Date) {
            return value;
        }

        if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return new Date(value + "T00:00:00");
        }

        if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)) {
            return new Date(value.replace(" ", "T"));
        }

        return new Date(value);
    }

    function formatCurrency(value) {
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            maximumFractionDigits: 0
        }).format(toNumber(value));
    }

    function formatDateLong(value) {
        var parsed = parseDate(value);
        if (!parsed || Number.isNaN(parsed.getTime())) {
            return "-";
        }

        return new Intl.DateTimeFormat("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric"
        }).format(parsed);
    }

    function formatDateTime(value) {
        var parsed = parseDate(value);
        if (!parsed || Number.isNaN(parsed.getTime())) {
            return "-";
        }

        return new Intl.DateTimeFormat("id-ID", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }).format(parsed);
    }

    function formatUnit(value, unitLabel) {
        return toNumber(value) + " " + unitLabel;
    }

    function getStockStatus(item) {
        if (toNumber(item.qty) === 0) {
            return "Kosong";
        }

        if (toNumber(item.qty) < toNumber(item.safety)) {
            return "Menipis";
        }

        return "Aman";
    }

    function deriveOrderStatus(lastNote, currentStatus) {
        var note = String(lastNote || "").toLowerCase();
        if (note.indexOf("diterima") !== -1 || note.indexOf("selesai") !== -1) {
            return "Terkirim";
        }

        if (note.indexOf("packing") !== -1 || note.indexOf("validasi") !== -1) {
            return "Diproses Gudang";
        }

        if (note.indexOf("berangkat") !== -1 || note.indexOf("kurir") !== -1 || note.indexOf("transit") !== -1) {
            return "Dalam Perjalanan";
        }

        return currentStatus || "Dalam Perjalanan";
    }

    function normalizeStockItem(item, index) {
        var safeItem = item || {};
        return {
            id: safeItem.id || [safeItem.kode || "BA", safeItem.upbjj || "UT", index + 1].join("-"),
            kode: String(safeItem.kode || "").trim(),
            judul: String(safeItem.judul || "").trim(),
            kategori: String(safeItem.kategori || "").trim(),
            upbjj: String(safeItem.upbjj || "").trim(),
            lokasiRak: String(safeItem.lokasiRak || "").trim(),
            harga: toNumber(safeItem.harga),
            qty: toNumber(safeItem.qty),
            safety: toNumber(safeItem.safety),
            catatanHTML: String(safeItem.catatanHTML || "").trim()
        };
    }

    function normalizeTrackingOrder(entry, index) {
        var safeEntry = entry || {};
        var base = safeEntry;

        if (!safeEntry.nomorDO && typeof safeEntry === "object" && safeEntry !== null) {
            var keyList = Object.keys(safeEntry);
            if (keyList.length) {
                base = Object.assign({ nomorDO: keyList[0] }, safeEntry[keyList[0]]);
            }
        }

        var route = Array.isArray(base.perjalanan) ? base.perjalanan : [];
        var nomorDO = String(base.nomorDO || "DO0000-000");

        return {
            nomorDO: nomorDO,
            nim: String(base.nim || "").trim(),
            nama: String(base.nama || "").trim(),
            upbjj: String(base.upbjj || "").trim(),
            status: String(base.status || "Diproses Gudang"),
            ekspedisi: String(base.ekspedisi || "").trim(),
            tanggalKirim: normalizeDateInput(base.tanggalKirim),
            paketKode: String(base.paketKode || base.paket || "").trim(),
            total: toNumber(base.total),
            perjalanan: route.map(function mapRoute(step, routeIndex) {
                return {
                    id: step.id || nomorDO + "-STEP-" + (routeIndex + 1),
                    waktu: String(step.waktu || timestampNow()),
                    keterangan: String(step.keterangan || "").trim()
                };
            })
        };
    }

    function normalizeData(rawData) {
        var safeData = rawData || {};

        return {
            upbjjList: Array.isArray(safeData.upbjjList) ? safeData.upbjjList.slice() : [],
            kategoriList: Array.isArray(safeData.kategoriList) ? safeData.kategoriList.slice() : [],
            pengirimanList: Array.isArray(safeData.pengirimanList) ? safeData.pengirimanList.map(function mapShipping(item) {
                return {
                    kode: String(item.kode || "").trim(),
                    nama: String(item.nama || "").trim()
                };
            }) : [],
            paket: Array.isArray(safeData.paket) ? safeData.paket.map(function mapPackage(item) {
                return {
                    kode: String(item.kode || "").trim(),
                    nama: String(item.nama || "").trim(),
                    isi: Array.isArray(item.isi) ? item.isi.slice() : [],
                    harga: toNumber(item.harga)
                };
            }) : [],
            stok: Array.isArray(safeData.stok) ? safeData.stok.map(normalizeStockItem) : [],
            tracking: Array.isArray(safeData.tracking) ? safeData.tracking.map(normalizeTrackingOrder) : []
        };
    }

    function generateNextDoNumber(orderList) {
        var currentYear = new Date().getFullYear();
        var prefix = "DO" + currentYear + "-";
        var maxSequence = 0;

        (orderList || []).forEach(function inspectOrder(order) {
            var nomorDO = String(order.nomorDO || "");
            if (nomorDO.indexOf(prefix) !== 0) {
                return;
            }

            var parts = nomorDO.split("-");
            var sequence = Number(parts[1]);
            if (Number.isFinite(sequence)) {
                maxSequence = Math.max(maxSequence, sequence);
            }
        });

        return prefix + String(maxSequence + 1).padStart(3, "0");
    }

    function loadTemplates(templateMap) {
        var keys = Object.keys(templateMap);
        return Promise.all(keys.map(function loadSingleTemplate(key) {
            return fetchText(templateMap[key]).then(function buildTemplate(templateText) {
                return [key, templateText];
            });
        })).then(function mapTemplates(entries) {
            return entries.reduce(function reduceTemplates(accumulator, entry) {
                accumulator[entry[0]] = entry[1];
                return accumulator;
            }, {});
        });
    }

    windowObject.ApiService = {
        clone: clone,
        fetchJson: fetchJson,
        formatCurrency: formatCurrency,
        formatDateLong: formatDateLong,
        formatDateTime: formatDateTime,
        formatUnit: formatUnit,
        generateNextDoNumber: generateNextDoNumber,
        getStockStatus: getStockStatus,
        deriveOrderStatus: deriveOrderStatus,
        loadTemplates: loadTemplates,
        normalizeData: normalizeData,
        normalizeDateInput: normalizeDateInput,
        normalizeStockItem: normalizeStockItem,
        normalizeTrackingOrder: normalizeTrackingOrder,
        stripHtml: stripHtml,
        timestampNow: timestampNow,
        toNumber: toNumber,
        todayInputValue: todayInputValue
    };
})(window);
