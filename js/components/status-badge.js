(function registerStatusBadgeFactory(windowObject) {
    var registry = windowObject.BahanAjarComponents = windowObject.BahanAjarComponents || {};

    registry.registerStatusBadge = function registerStatusBadge(template) {
        Vue.component("status-badge", {
            template: template,
            props: {
                status: {
                    type: String,
                    required: true
                },
                noteHtml: {
                    type: String,
                    default: ""
                }
            },
            data: function dataFactory() {
                return {
                    showNote: false
                };
            },
            computed: {
                toneClass: function toneClass() {
                    if (this.status === "Aman") {
                        return "status-safe";
                    }

                    if (this.status === "Menipis") {
                        return "status-warning";
                    }

                    return "status-danger";
                },
                plainNote: function plainNote() {
                    return ApiService.stripHtml(this.noteHtml);
                }
            }
        });
    };
})(window);
