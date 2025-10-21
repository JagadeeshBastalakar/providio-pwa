// color name sfrom www.color-name.com

// Fetch the theme from the .env file
const theme = process.env.CUSTOM_THEME

const colors = {
    // generic color do not remove
    white: '#ffffff',
    black: '#000',
    antiFlashWhite: '#f3f3f3',
    seaGreen: '#2e844a',
    cadmiumRed: '#ea001e',

    // default colors
    starCommandBlue: '#097FB3',
    skyBlue: '#6dccee',
    seaBlue: '#07658f',
    blueJeans: '#56c4eb',
    spanishRed: '#e60023',
    darkSeaGreen: '#0bb723',
    onyx: '#393939',
    chineseSilver: '#cccccc',
    cinnabar: '#ef4323',
    lightGreen: '#CDEFC4',

    // crunchy colors
    tangelo: '#f47521',
    royalOrange: '#ff944d',
    crunchyYellow: '#f47521',
    darkGunmetal: '#23252b',
    venetianRed: '#ef4323'
}

const defaultTheme = {
    primaryColor: colors.starCommandBlue,
    secondaryColor: colors.skyBlue,

    bodybgColor: colors.white,
    pageBgColor: colors.white,

    bodybgColorInverted: colors.white,
    textColorInverted: colors.black,

    headerBgColor: colors.white,
    listMenuColor: colors.black,

    bgColor1: colors.skyBlue,
    bgColor2: colors.blueJeans,
    cartItemsBadgeBgColor: colors.starCommandBlue,

    textColor: colors.black,
    textColorInvert: colors.white,
    errorRed: colors.cinnabar,
    promoTextcolor: colors.darkSeaGreen,
    toastBgColor: colors.lightGreen,

    linkColor: colors.starCommandBlue,

    primaryButtonColor: colors.starCommandBlue,
    buttonHoverColor: colors.seaBlue,
    primaryButtonText: colors.white,

    outlineButtonColor: colors.starCommandBlue,
    outlineButtonText: colors.starCommandBlue,

    inputFocusBgColor: colors.white,
    borderColor1: colors.chineseSilver,

    modalPopupBgColor: colors.white,
    modalPopupColor: colors.black,

    successAlertPopColor: colors.seaGreen,
    errorAlertPopColor: colors.cadmiumRed
}
const crunchyTheme = {
    // CONST USING IN SITE

    primaryColor: colors.tangelo,
    secondaryColor: colors.royalOrange,

    bodybgColor: colors.black,
    pageBgColor: colors.black,

    bodybgColorInverted: colors.antiFlashWhite,
    textColorInverted: colors.black,

    headerBgColor: colors.darkGunmetal,
    headerLogoBgColor: colors.white, // if require else make it transparent
    listMenuColor: colors.white,

    bgColor1: colors.skyBlue,
    bgColor2: colors.blueJeans,
    cartItemsBadgeBgColor: colors.tangelo,

    textColor: colors.white,
    textColorInvert: colors.black,
    errorRed: colors.cadmiumRed,
    promoTextcolor: colors.seaGreen,
    toastBgColor: colors.lightGreen,

    linkColor: colors.tangelo,

    primaryButtonColor: colors.tangelo,
    buttonHoverColor: colors.royalOrange,
    primaryButtonText: colors.white,

    outlineButtonColor: colors.tangelo,
    outlineButtonText: colors.white,

    inputFocusBgColor: colors.white,
    borderColor1: colors.chineseSilver,

    modalPopupBgColor: colors.white,
    modalPopupColor: colors.black,

    successAlertPopColor: colors.seaGreen,
    errorAlertPopColor: colors.cadmiumRed
}

const getCustomColors = () => {
    if (theme === 'defaultTheme') {
        return defaultTheme
    } else if (theme === 'crunchyTheme') {
        return crunchyTheme
    } else {
        return defaultTheme // default theme
    }
}

const customColors = getCustomColors(theme)

export default customColors
