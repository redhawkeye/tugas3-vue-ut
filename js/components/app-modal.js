(function registerAppModalFactory(windowObject) {
    var registry = windowObject.BahanAjarComponents = windowObject.BahanAjarComponents || {};

    registry.registerAppModal = function registerAppModal(template) {
        Vue.component("app-modal", {
            template: template,
            props: {
                open: {
                    type: Boolean,
                    default: false
                },
                title: {
                    type: String,
                    default: ""
                },
                message: {
                    type: String,
                    default: ""
                },
                confirmText: {
                    type: String,
                    default: "Konfirmasi"
                },
                tone: {
                    type: String,
                    default: "danger"
                }
            }
        });
    };
})(window);
