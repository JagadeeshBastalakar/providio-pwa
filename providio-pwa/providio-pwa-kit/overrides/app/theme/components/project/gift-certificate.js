export default {
    baseStyle: () => ({
        gcInfo: {
            width: {base: '100%', lg: '40%'},
            paddingBottom: '14',
            borderRadius: 'base'
        },
        gcForm: {
            width: {base: '100%', lg: '60%'},
            paddingBottom: '14',
            borderRadius: 'base'
        },
        gc: {
            flexDirection: {base: 'column', sm: 'row', lg: 'row'}
        },
        gcFormHeading: {
            fontSize: '2xl',
            paddingLeft: {base: '1rem'}
        }
    }),
    parts: ['gcInfo', 'gcForm', 'gc']
}
