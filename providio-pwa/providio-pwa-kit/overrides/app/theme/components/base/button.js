export default {
    baseStyle: {
        borderRadius: '0',
        fontWeight: 'medium',
        textTransform: 'uppercase',
        _disabled: {
            opacity: 0.65
        },
        height: {base: 5, md: 8}
    },
    variants: {
        primary: {
            color: 'primaryButtonText',
            bg: 'primaryButtonColor',
            fontStyle: 'normal',
            fontSize: {base: 's'},
            letterSpacing: 'wide',
            _hover: {
                bg: 'buttonHoverColor',
                textDecoration: 'none',
                _disabled: {bg: 'buttonHoverColor'}
            },
            _active: {bg: 'buttonHoverColor', textDecoration: 'none'}
        },
        outline: {
            color: 'primaryColor',
            bg: 'transparent',
            fontStyle: 'normal',
            fontSize: {base: 's'},
            letterSpacing: 'wide',
            _hover: {bg: 'transparent', color: 'primaryColor', textDecoration: 'none'},
            _active: {bg: 'transparent', color: 'primaryColor', textDecoration: 'none'},
            borderColor: 'outlineButtonColor',
            borderStyle: 'solid',
            borderWidth: '1px'
        },
        'buy-now': {
            color: 'white',
            bg: '#fb641b',
            fontStyle: 'normal',
            fontSize: {base: 's'},
            letterSpacing: 'wide',
            _hover: {bg: '#fb641b', color: 'white', textDecoration: 'none'},
            _active: {bg: '#fb641b', color: 'white', textDecoration: 'none'},
            borderColor: 'buttonColor',
            borderStyle: 'solid',
            borderWidth: '1px'
        },
        solid: (props) => {
            if (props.colorScheme === 'blue') {
                return {
                    backgroundColor: 'primaryButtonColor',
                    color: 'white',
                    _hover: {
                        bg: 'buttonHoverColor',
                        textDecoration: 'none',
                        _disabled: {bg: 'buttonHoverColor'}
                    },
                    _active: {bg: 'buttonHoverColor', textDecoration: 'none'}
                }
            }
            if (props.colorScheme === 'yellow') {
                return {
                    backgroundColor: 'primaryButtonColor',
                    color: 'white',
                    _hover: {
                        bg: 'buttonHoverColor',
                        textDecoration: 'none',
                        _disabled: {bg: 'gray.500'}
                    },
                    _active: {bg: 'primaryButtonColor', textDecoration: 'none'}
                }
            }
            return {}
        },
        footer: {
            fontSize: 'sm',
            backgroundColor: 'gray.100',
            color: 'black',
            _hover: {bg: 'gray.200'},
            _active: {bg: 'gray.300'},
            paddingLeft: 3,
            paddingRight: 3
        },
        link: (props) => ({
            color: props.colorScheme === 'red' ? 'red.500' : 'primaryButtonColor',
            fontWeight: 'normal',
            minWidth: '1em',
            lineHeight: 4,
            textTransform: 'none'
        }),
        'menu-link': {
            color: 'black',
            justifyContent: 'flex-start',
            fontSize: 'sm',
            _hover: {
                bg: 'gray.50'
            },
            _activeLink: {
                bg: 'gray.50',
                borderLeft: 'solid',
                borderLeftColor: 'gray.600',
                borderLeftWidth: '4px'
            }
        },
        'menu-link-mobile': {
            color: 'black',
            justifyContent: 'flex-start',
            fontSize: 'sm',
            _hover: {
                bg: 'gray.50'
            },
            _activeLink: {
                bg: 'gray.50',
                borderLeft: 'solid',
                borderLeftColor: 'gray.300',
                borderLeftWidth: '4px'
            }
        },
        'search-link': {
            color: 'black',
            justifyContent: 'flex-start',
            fontSize: 'sm',
            _hover: {textDecoration: 'none'}
        }
    },
    sizes: {
        md: {
            height: [8, 11],
            minWidth: 11
        }
    },
    defaultProps: {
        colorScheme: 'blue'
    }
}
