module.exports.getConfiguration = function () {
    return {
        globalSettings: {
            providers: [
                'imageService'
            ]
        },
        pageContextTypes: {
            homepage: {
                providers: [
                    'tracking'
                ]
            },
            product: {
                providers: [
                    'examplePdpProvider'
                ]
            },
            search: {
                providers: [
                    'examplePlpProvider'
                ]
            }
        }
    };
};
