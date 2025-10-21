import React from 'react'
import {
    FlagATIcon,
    FlagAUIcon,
    FlagBEIcon,
    FlagBGIcon,
    FlagCAIcon,
    FlagCHIcon,
    FlagCNIcon,
    FlagCYIcon,
    FlagCZIcon,
    FlagDEIcon,
    FlagDKIcon,
    FlagEEIcon,
    FlagESIcon,
    FlagFIIcon,
    FlagFRIcon,
    FlagGBIcon,
    FlagGRIcon,
    FlagHRIcon,
    FlagHUIcon,
    FlagIEIcon,
    FlagISIcon,
    FlagITIcon,
    FlagJPIcon,
    FlagLIIcon,
    FlagLTIcon,
    FlagLUIcon,
    FlagLVIcon,
    FlagMCIcon,
    FlagMDIcon,
    FlagMTIcon,
    FlagNLIcon,
    FlagNOIcon,
    FlagNZIcon,
    FlagPLIcon,
    FlagPTIcon,
    FlagROIcon,
    FlagSEIcon,
    FlagSIIcon,
    FlagSKIcon,
    FlagUSIcon
} from '../../components/icons'

export const flags = {
    AT: <FlagATIcon width={'2rem'} height={'2rem'} />,
    AU: <FlagAUIcon width={'2rem'} height={'2rem'} />,
    BE: <FlagBEIcon width={'2rem'} height={'2rem'} />,
    BG: <FlagBGIcon width={'2rem'} height={'2rem'} />,
    CA: <FlagCAIcon width={'2rem'} height={'2rem'} />,
    CH: <FlagCHIcon width={'2rem'} height={'2rem'} />,
    CN: <FlagCNIcon width={'2rem'} height={'2rem'} />,
    CY: <FlagCYIcon width={'2rem'} height={'2rem'} />,
    CZ: <FlagCZIcon width={'2rem'} height={'2rem'} />,
    DE: <FlagDEIcon width={'2rem'} height={'2rem'} />,
    DK: <FlagDKIcon width={'2rem'} height={'2rem'} />,
    EE: <FlagEEIcon width={'2rem'} height={'2rem'} />,
    ES: <FlagESIcon width={'2rem'} height={'2rem'} />,
    FI: <FlagFIIcon width={'2rem'} height={'2rem'} />,
    FR: <FlagFRIcon width={'2rem'} height={'2rem'} />,
    GB: <FlagGBIcon width={'2rem'} height={'2rem'} />,
    GR: <FlagGRIcon width={'2rem'} height={'2rem'} />,
    HR: <FlagHRIcon width={'2rem'} height={'2rem'} />,
    HU: <FlagHUIcon width={'2rem'} height={'2rem'} />,
    IE: <FlagIEIcon width={'2rem'} height={'2rem'} />,
    IS: <FlagISIcon width={'2rem'} height={'2rem'} />,
    IT: <FlagITIcon width={'2rem'} height={'2rem'} />,
    JP: <FlagJPIcon width={'2rem'} height={'2rem'} />,
    LI: <FlagLIIcon width={'2rem'} height={'2rem'} />,
    LT: <FlagLTIcon width={'2rem'} height={'2rem'} />,
    LU: <FlagLUIcon width={'2rem'} height={'2rem'} />,
    LV: <FlagLVIcon width={'2rem'} height={'2rem'} />,
    MC: <FlagMCIcon width={'2rem'} height={'2rem'} />,
    MD: <FlagMDIcon width={'2rem'} height={'2rem'} />,
    MT: <FlagMTIcon width={'2rem'} height={'2rem'} />,
    NL: <FlagNLIcon width={'2rem'} height={'2rem'} />,
    NO: <FlagNOIcon width={'2rem'} height={'2rem'} />,
    NZ: <FlagNZIcon width={'2rem'} height={'2rem'} />,
    PL: <FlagPLIcon width={'2rem'} height={'2rem'} />,
    PT: <FlagPTIcon width={'2rem'} height={'2rem'} />,
    RO: <FlagROIcon width={'2rem'} height={'2rem'} />,
    SE: <FlagSEIcon width={'2rem'} height={'2rem'} />,
    SI: <FlagSIIcon width={'2rem'} height={'2rem'} />,
    SK: <FlagSKIcon width={'2rem'} height={'2rem'} />,
    US: <FlagUSIcon width={'2rem'} height={'2rem'} />
}

export const zipCodeMsg = {
    US: '07001',
    CA: 'H0H 0H0'
}

export const nameRegex = /^[a-zA-Z]+$/
export const addressRegex = /^[a-zA-Z0-9\s,.'-]+$/
export const cityRegex = /^[a-zA-Z]+(?:[\s-][a-zA-Z]+)*$/
export const ca_PostalCodeRegex = /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/
export const zipCodeRegex = /^\d{5}(-\d{4})?$/
export const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
