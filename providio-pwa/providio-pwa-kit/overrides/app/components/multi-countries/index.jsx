import React, {useState, useEffect} from 'react'
import {FormattedMessage} from 'react-intl'
import {
    Box,
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalCloseButton,
    ModalBody,
    ModalFooter,
    Button,
    Divider,
    Text
} from '@chakra-ui/react'
import {getPathWithLocale} from '@salesforce/retail-react-app/app/utils/url'
import LoadingSpinner from '@salesforce/retail-react-app/app/components/loading-spinner'
import {useForm} from 'react-hook-form'
import useMultiSite from '@salesforce/retail-react-app/app/hooks/use-multi-site'
import MultiCountriesFields from '../forms/multiCountries-fields'
import {useCustomObject} from '../../hooks/use-custom-object'
import {getFlagIcon} from '../forms/useAddressFields'
import {findFullName} from '../../utils/custom-utils'
import logger from '@salesforce/retail-react-app/app/utils/logger-instance'

const MultiCountriesPopUp = () => {
    const form = useForm()
    const {getValues} = form
    const {locale, buildUrl} = useMultiSite()
    const [isOpen, setIsOpen] = useState(false)
    const [regions, setRegions] = useState([])
    const [countries, setCountries] = useState([])
    const [languages, setLanguages] = useState([])
    const [countryRegionsAndLanguage, setCountryRegionsAndLanguage] = useState()

    const FetchRegions = async () => {
        try {
            const data = await useCustomObject({objectTypeId: 'RegionalList'})
            const formattedRegions = data?.map((item) => ({
                value: item.key_value_string,
                label: item.c_displayName,
                countries: item.c_countryList.split(', ').map((country) => ({
                    value: country
                }))
            }))
            setRegions(formattedRegions)
        } catch (error) {
            logger.error('Error in Fetching Regions:', error)
        }
    }

    const FetchCountries = async () => {
        try {
            const data = await useCustomObject({objectTypeId: 'countryList'})
            const formattedCountries = data?.map((item) => ({
                value: item.c_countryCode,
                label: item.key_value_string,
                languages: item.c_languages.split(',').map((language) => ({
                    value: language
                }))
            }))
            setCountries(formattedCountries)
        } catch (error) {
            logger.error('Error in Fetching Countries:', error)
        }
    }

    const FetchLanguages = async () => {
        try {
            const data = await useCustomObject({objectTypeId: 'languageList'})
            const formattedLanguages = data?.map((item) => ({
                value: item.c_languageCode,
                label: item.key_value_string
            }))
            setLanguages(formattedLanguages)
        } catch (error) {
            logger.error('Error in Fetching Languages:', error)
        }
    }

    useEffect(() => {
        FetchRegions()
        FetchCountries()
        FetchLanguages()
    }, [])

    // Check for localStorage availability and load data after component mounts
    useEffect(() => {
        if (
            typeof window !== 'undefined' &&
            regions.length &&
            countries.length &&
            languages.length
        ) {
            if (localStorage.getItem('selectedCountryRegionLanguage')) {
                let MCObj = JSON.parse(localStorage.getItem('selectedCountryRegionLanguage'))
                const [localeID, countryID] = locale?.id ? locale.id.split('-') : []
                const isNorthAmericaRegion = ['US', 'CA'].includes(countryID)
                const isOceaniaRegion = ['AU', 'NZ'].includes(countryID)
                if (
                    MCObj &&
                    (countryID !== MCObj?.country?.value || localeID !== MCObj?.language?.value)
                ) {
                    MCObj.flagIcon = countryID
                    MCObj.country.value = countryID
                    MCObj.country.label = findFullName(countryID, countries)
                    MCObj.language.value = localeID
                    MCObj.language.label = findFullName(localeID, languages)
                    MCObj.region.value = isNorthAmericaRegion ? 'US' : isOceaniaRegion ? 'AU' : 'EU'
                    MCObj.region.label = isNorthAmericaRegion
                        ? 'North America'
                        : isOceaniaRegion
                        ? 'Oceania'
                        : 'Europe'
                    localStorage.setItem('selectedCountryRegionLanguage', JSON.stringify(MCObj))
                }
                setCountryRegionsAndLanguage(MCObj)
            }
        }
    }, [regions.length, countries.length, languages.length])

    const openModal = () => {
        setIsOpen(true)
    }
    const closeModal = () => setIsOpen(false)
    const handleKeyDown = (event) => {
        if (event.key === 'Enter') {
            event.preventDefault()
            openModal()
        }
    }

    const updateSitewithLocale = (params, regions, countries, languages) => {
        // Fetch updated values from the form
        const formValues = getValues()
        const values = Object.keys(formValues).reduce((acc, key) => {
            acc[key.trim().replace(' :', '')] = formValues[key]
            return acc
        }, {})

        // Update site locale and URL
        params.target.value = `${values?.language}-${values?.country}`
        const newUrl = getPathWithLocale(params?.target?.value, buildUrl, {
            disallowParams: ['refine']
        })
        closeModal()

        const updatedCountryRegionLanguageValues = {
            region: {
                value: values?.region || countryRegionsAndLanguage?.region?.value || 'US',
                label:
                    findFullName(values?.region, regions) ||
                    countryRegionsAndLanguage?.region?.label ||
                    'North America'
            },
            country: {
                value: values?.country || countryRegionsAndLanguage?.country?.value || 'US',
                label:
                    findFullName(values?.country, countries) ||
                    countryRegionsAndLanguage?.country?.label ||
                    'United States'
            },
            language: {
                value: values?.language || countryRegionsAndLanguage?.language?.value || 'en',
                label:
                    findFullName(values?.language, languages) ||
                    countryRegionsAndLanguage?.language?.label ||
                    'English'
            },
            flagIcon: values?.country || countryRegionsAndLanguage?.flagIcon || 'US'
        }

        // Save selected values to localStorage
        if (typeof window !== 'undefined' && localStorage) {
            localStorage.setItem(
                'selectedCountryRegionLanguage',
                JSON.stringify(updatedCountryRegionLanguageValues)
            )
        }

        window.location = newUrl
    }

    return (
        <Box sx={{margin: {base: '0', lg: '10px'}}}>
            <Button
                color="currentColor"
                cursor="pointer"
                onClick={openModal}
                fontSize="0.75rem"
                aria-label="Choose your location"
                tabIndex="0"
                onKeyDown={handleKeyDown}
                display="flex"
                alignItems="center"
                justifyContent="center"
                padding="0"
                margin="0"
                style={{
                    background: 'none',
                    border: 'none'
                }}
            >
                {getFlagIcon(countryRegionsAndLanguage?.flagIcon || 'US')}

                <Box display={{base: 'block', lg: 'none'}}>
                    <Text
                        paddingLeft="5px"
                        fontSize="16px"
                        textTransform="none"
                        fontWeight="normal"
                    >
                        <FormattedMessage
                            defaultMessage="Change Country"
                            id="change_country_text"
                        />
                    </Text>
                </Box>
            </Button>

            <Modal isOpen={isOpen} onClose={closeModal}>
                <ModalOverlay />
                <ModalContent>
                    <ModalHeader>
                        <ModalCloseButton />
                    </ModalHeader>

                    <ModalBody textAlign="center" padding="20px">
                        <Box as={'h3'} fontSize={'1.5rem'} fontWeight={900}>
                            <FormattedMessage
                                defaultMessage="Choose Your Location"
                                id="location_selection_text"
                            />
                        </Box>
                        <Box fontSize={'1rem'}>
                            <FormattedMessage
                                defaultMessage="Choose your delivery destination to see the correct product selection."
                                id="destination_selection_text"
                            />
                        </Box>
                        <Divider
                            colorScheme="black"
                            border={'1px solid #999'}
                            margin={'24px 0 22px'}
                        />
                        {regions?.length ? (
                            <MultiCountriesFields
                                form={form}
                                regions={regions}
                                countries={countries}
                                languages={languages}
                                sessionData={countryRegionsAndLanguage}
                            />
                        ) : (
                            <LoadingSpinner />
                        )}
                    </ModalBody>

                    <ModalFooter justifyContent={'space-between'}>
                        <Button
                            colorScheme="blue"
                            onClick={(target) =>
                                updateSitewithLocale(target, regions, countries, languages)
                            }
                        >
                            <FormattedMessage
                                defaultMessage="Apply"
                                id="multi_countries_fields.button.apply"
                            />
                        </Button>
                        <Button colorScheme="blue" onClick={closeModal}>
                            <FormattedMessage
                                defaultMessage="Cancel"
                                id="multi_countries_fields.button.cancel"
                            />
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </Box>
    )
}

export default MultiCountriesPopUp
