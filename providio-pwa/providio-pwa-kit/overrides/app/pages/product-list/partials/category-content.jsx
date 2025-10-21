import React, {useEffect, useState, useRef} from 'react'
import PropTypes from 'prop-types'
import {useHistory, useLocation, useParams} from 'react-router-dom'
import {FormattedMessage, useIntl} from 'react-intl'
import {Helmet} from 'react-helmet'
import {
    useCategory,
    useCustomerId,
    useProductSearch,
    useShopperCustomersMutation,
    useCustomerType
} from '@salesforce/commerce-sdk-react'
import {useServerContext} from '@salesforce/pwa-kit-react-sdk/ssr/universal/hooks'
// Components
import {
    Box,
    Flex,
    SimpleGrid,
    Select,
    Text,
    Heading,
    FormControl,
    Stack,
    useDisclosure,
    Button,
    Modal,
    ModalHeader,
    ModalBody,
    ModalFooter,
    ModalContent,
    ModalCloseButton,
    ModalOverlay,
    Drawer,
    DrawerBody,
    DrawerHeader,
    DrawerOverlay,
    DrawerContent,
    DrawerCloseButton,
    useBreakpointValue,
    Grid
} from '@salesforce/retail-react-app/app/components/shared/ui'
// Project Components
import ProductTile, {Skeleton as ProductTileSkeleton} from '../../../components/product-tile'
import Refinements from '@salesforce/retail-react-app/app/pages/product-list/partials/refinements'
import CategoryLinks from '@salesforce/retail-react-app/app/pages/product-list/partials/category-links'
import SelectedRefinements from '@salesforce/retail-react-app/app/pages/product-list/partials/selected-refinements'
import EmptySearchResults from '@salesforce/retail-react-app/app/pages/product-list/partials/empty-results'
import PageHeader from '@salesforce/retail-react-app/app/pages/product-list/partials/page-header'
import AbovePageHeader from '@salesforce/retail-react-app/app/pages/product-list/partials/above-page-header'
import PageDesignerPromotionalBanner from './page-designer-promotional-banner.jsx'
import AppendTiles from './append-tiles.jsx'
// Icons
import {FilterIcon, ChevronDownIcon} from '../../../components/icons'
// Hooks
import {useLimitUrls, useSortUrls, useSearchParams} from '@salesforce/retail-react-app/app/hooks'
import {useToast} from '@salesforce/retail-react-app/app/hooks/use-toast'
import useEinstein from '@salesforce/retail-react-app/app/hooks/use-einstein'
import useDatacloud from '@salesforce/retail-react-app/app/hooks/use-datacloud'
import useActiveData from '@salesforce/retail-react-app/app/hooks/use-active-data'
import useNavigation from '@salesforce/retail-react-app/app/hooks/use-navigation'
import LoadingSpinner from '@salesforce/retail-react-app/app/components/loading-spinner'
import {useWishList} from '@salesforce/retail-react-app/app/hooks/use-wish-list'
import {isHydrated} from '@salesforce/retail-react-app/app/utils/utils'
import {getPowerReviewAPIKeys, showTileRatings} from '../../../utils/power-reviews-utils'
import {addToWishlist} from '../../../google-services/plp/add-to-wishlist'
// Others
import {HTTPNotFound, HTTPError} from '@salesforce/pwa-kit-react-sdk/ssr/universal/errors'
import logger from '@salesforce/retail-react-app/app/utils/logger-instance'
// Constants
import {
    DEFAULT_LIMIT_VALUES,
    API_ERROR_MESSAGE,
    MAX_CACHE_AGE,
    TOAST_ACTION_VIEW_WISHLIST,
    TOAST_MESSAGE_ADDED_TO_WISHLIST,
    TOAST_MESSAGE_REMOVED_FROM_WISHLIST,
    STALE_WHILE_REVALIDATE,
    PRODUCT_LIST_IMAGE_VIEW_TYPE,
    PRODUCT_LIST_SELECTABLE_ATTRIBUTE_ID,
    DEFAULT_SEARCH_PARAMS
} from '../../../constants'
// google services
import {useGoogleServices} from '../../../google-services/hooks/use-google-services'
import {viewItemList} from '../../../google-services/plp/view-item-list'
// NOTE: You can ignore certain refinements on a template level by updating the below
// list of ignored refinements.
const REFINEMENT_DISALLOW_LIST = ['c_isNew']

// preference
import {useSiteCustomPreferences} from '../../../hooks/use-site-custom-preferences.js'
/*
 * This is a simple product listing page. It displays a paginated list
 * of product hit objects. Allowing for sorting and filtering based on the
 * allowable filters and sort refinements.
 */
const CategoryContent = (props) => {
    // Using destructuring to omit properties; we must rename `isLoading` because we use a different
    // `isLoading` later in this function.
    // eslint-disable-next-line react/prop-types, @typescript-eslint/no-unused-vars
    const {isLoading: _unusedIsLoading, staticContext, ...rest} = props
    const {isOpen, onOpen, onClose} = useDisclosure()
    const {formatMessage} = useIntl()
    const navigate = useNavigation()
    const history = useHistory()
    const params = useParams()
    const location = useLocation()
    const toast = useToast()
    const einstein = useEinstein()
    const datacloud = useDatacloud()
    const activeData = useActiveData()
    const {res} = useServerContext()
    const customerId = useCustomerId()
    const [searchParams, {stringify: stringifySearchParams}] = useSearchParams()
    const urlParams = new URLSearchParams(location.search)
    const {isRegistered} = useCustomerType()

    /**************** Page State ****************/
    const [filtersLoading, setFiltersLoading] = useState(false)
    const [wishlistLoading, setWishlistLoading] = useState([])
    const [sortOpen, setSortOpen] = useState(false)
    const [clickCount, setClickCount] = useState(0)
    const [tiles, setTiles] = useState([])
    const [offSetValue, setOffSetValue] = useState(searchParams.offset)
    const [isFilterSelected, setFilterSelected] = useState(false)
    const isFetchingRef = useRef(false)

    function loadMore() {
        setClickCount((prevData) => prevData + 1)
    }

    let searchQuery = urlParams.get('q')
    const isSearch = !!searchQuery

    if (params.categoryId) {
        searchParams._refine.push(`cgid=${params.categoryId}`)
    }

    /**************** Mutation Actions ****************/
    const {mutateAsync: createCustomerProductListItem} = useShopperCustomersMutation(
        'createCustomerProductListItem'
    )
    const {mutateAsync: deleteCustomerProductListItem} = useShopperCustomersMutation(
        'deleteCustomerProductListItem'
    )

    /**************** Query Actions ****************/
    const {
        isLoading,
        isFetched,
        isRefetching,
        data: productSearchResult
    } = useProductSearch(
        {
            parameters: {
                ...searchParams,
                perPricebook: true,
                allVariationProperties: true,
                allImages: true,
                expand: [
                    'promotions',
                    'variations',
                    'prices',
                    'images',
                    'page_meta_tags',
                    'custom_properties'
                ],
                refine: searchParams._refine
            }
        },
        {
            keepPreviousData: true
        }
    )

    const {error, data: category} = useCategory(
        {
            parameters: {
                id: params.categoryId
            }
        },
        {
            enabled: !isSearch && !!params.categoryId
        }
    )

    // Apply disallow list to refinements.
    if (productSearchResult?.refinements) {
        productSearchResult.refinements = productSearchResult.refinements.filter(
            ({attributeId}) => !REFINEMENT_DISALLOW_LIST.includes(attributeId)
        )
    }

    /**************** Error Handling ****************/
    const errorStatus = error?.response?.status
    switch (errorStatus) {
        case undefined:
            // No Error.
            break
        case 404:
            throw new HTTPNotFound('Category Not Found.')
        default:
            throw new HTTPError(errorStatus, `HTTP Error ${errorStatus} occurred.`)
    }

    /**************** Response Handling ****************/
    if (res) {
        res.set(
            'Cache-Control',
            `s-maxage=${MAX_CACHE_AGE}, stale-while-revalidate=${STALE_WHILE_REVALIDATE}`
        )
    }

    // Reset scroll position when `isRefetching` becomes `true`.
    useEffect(() => {
        isRefetching && window.scrollTo(0, 0)
        setFiltersLoading(isRefetching)
    }, [isRefetching])

    /**************** Render Variables ****************/
    const [isLoadMoreVisible, setIsLoadMoreVisible] = useState(true)
    const basePath = `${location.pathname}${location.search}`
    const showNoResults = !isLoading && productSearchResult && !productSearchResult?.hits
    const showLoadMore =
        !isLoading &&
        productSearchResult?.hits?.length >= DEFAULT_SEARCH_PARAMS.limit &&
        isLoadMoreVisible
    const {sortingOptions} = productSearchResult || {}
    const selectedSortingOptionLabel =
        sortingOptions?.find(
            (option) => option.id === productSearchResult?.selectedSortingOption
        ) ?? sortingOptions?.[0]

    // Get urls to be used for pagination, page size changes, and sorting.
    const sortUrls = useSortUrls({options: sortingOptions})
    const limitUrls = useLimitUrls()

    /**************** Action Handlers ****************/
    const {data: wishlist} = useWishList()
    const addItemToWishlist = async (product) => {
        setWishlistLoading([...wishlistLoading, product.productId])

        // TODO: This wishlist object is from an old API, we need to replace it with the new one.
        const listId = wishlist.id
        await createCustomerProductListItem(
            {
                parameters: {customerId, listId},
                body: {
                    quantity: 1,
                    public: false,
                    priority: 1,
                    type: 'product',
                    productId: product.productId
                }
            },
            {
                onError: () => {
                    toast({
                        title: formatMessage(API_ERROR_MESSAGE),
                        status: 'error'
                    })
                },
                onSuccess: () => {
                    toast({
                        title: formatMessage(TOAST_MESSAGE_ADDED_TO_WISHLIST, {quantity: 1}),
                        status: 'success',
                        action: (
                            // it would be better if we could use <Button as={Link}>
                            // but unfortunately the Link component is not compatible
                            // with Chakra Toast, since the ToastManager is rendered via portal
                            // and the toast doesn't have access to intl provider, which is a
                            // requirement of the Link component.
                            <Button
                                variant="link"
                                onClick={() =>
                                    navigate(isRegistered ? '/account/wishlist' : '/guest/wishlist')
                                }
                            >
                                {formatMessage(TOAST_ACTION_VIEW_WISHLIST)}
                            </Button>
                        )
                    })
                    // google services
                    addToWishlist(product, gaMeasurementID, gtmID, addEvent, addLayer)
                },
                onSettled: () => {
                    setWishlistLoading(wishlistLoading.filter((id) => id !== product.productId))
                }
            }
        )
    }

    const removeItemFromWishlist = async (product) => {
        setWishlistLoading([...wishlistLoading, product.productId])

        const listId = wishlist.id
        const itemId = wishlist.customerProductListItems.find(
            (i) => i.productId === product.productId
        ).id

        await deleteCustomerProductListItem(
            {
                body: {},
                parameters: {customerId, listId, itemId}
            },
            {
                onError: () => {
                    toast({
                        title: formatMessage(API_ERROR_MESSAGE),
                        status: 'error'
                    })
                },
                onSuccess: () => {
                    toast({
                        title: formatMessage(TOAST_MESSAGE_REMOVED_FROM_WISHLIST),
                        status: 'success'
                    })
                },
                onSettled: () => {
                    setWishlistLoading(wishlistLoading.filter((id) => id !== product.productId))
                }
            }
        )
    }

    // Toggles filter on and off
    const toggleFilter = (value, attributeId, selected, allowMultiple = true) => {
        const searchParamsCopy = {...searchParams}

        // Remove the `offset` search param if present.
        delete searchParamsCopy.offset
        setFilterSelected(true)

        // If we aren't allowing for multiple selections, simply clear any value set for the
        // attribute, and apply a new one if required.
        if (!allowMultiple) {
            const previousValue = searchParamsCopy.refine[attributeId]
            delete searchParamsCopy.refine[attributeId]

            // Note the loose comparison, for "string != number" checks.
            if (!selected && value.value != previousValue) {
                searchParamsCopy.refine[attributeId] = value.value
            }
        } else {
            // Get the attibute value as an array.
            let attributeValue = searchParamsCopy.refine[attributeId] || []

            // Ensure that the value is still converted into an array if it's a `string` or `number`.
            if (typeof attributeValue === 'string') {
                attributeValue = attributeValue.split('|')
            } else if (typeof attributeValue === 'number') {
                attributeValue = [attributeValue]
            }

            // Either set the value, or filter the value out.
            if (!selected) {
                attributeValue.push(value.value)
            } else {
                // Note the loose comparison, for "string != number" checks.
                attributeValue = attributeValue?.filter((v) => v != value.value)
            }

            // Update the attribute value in the new search params.
            searchParamsCopy.refine[attributeId] = attributeValue

            // If the update value is an empty array, remove the current attribute key.
            if (searchParamsCopy.refine[attributeId].length === 0) {
                delete searchParamsCopy.refine[attributeId]
            }
        }

        if (isSearch) {
            navigate(`/search?${stringifySearchParams(searchParamsCopy)}`)
        } else {
            navigate(`/category/${params.categoryId}?${stringifySearchParams(searchParamsCopy)}`)
        }
    }

    // Clears all filters
    const resetFilters = () => {
        const newSearchParams = {
            ...searchParams,
            refine: []
        }
        const newPath = isSearch
            ? `/search?${stringifySearchParams(newSearchParams)}`
            : `/category/${params.categoryId}?${stringifySearchParams(newSearchParams)}`

        navigate(newPath)
        setFilterSelected(false)
    }

    /**************** Einstein ****************/
    useEffect(() => {
        if (productSearchResult) {
            if (isSearch) {
                try {
                    einstein.sendViewSearch(searchQuery, productSearchResult)
                } catch (err) {
                    logger.error('Einstein sendViewSearch error', {
                        namespace: 'ProductList.useEffect',
                        additionalProperties: {error: err, searchQuery}
                    })
                }
                datacloud.sendViewSearchResults(searchParams, productSearchResult)
                activeData.sendViewSearch(searchParams, productSearchResult)
            } else {
                try {
                    const einsteincategory = {
                        id: productSearchResult.selectedRefinements.cgid
                    }
                    einstein.sendViewCategory(
                        category ? category : einsteincategory,
                        productSearchResult
                    )
                } catch (err) {
                    logger.error('Einstein sendViewCategory error', {
                        namespace: 'ProductList.useEffect',
                        additionalProperties: {error: err, category}
                    })
                }
                datacloud.sendViewCategory(searchParams, category, productSearchResult)
                activeData.sendViewCategory(searchParams, category, productSearchResult)
            }
        }
    }, [productSearchResult])

    /* Custom logic to show hide filter */
    const [hideFilter, setIsActive] = useState(false)
    const [isTransitionEnabled, setTransitionEnabled] = useState(false)
    const [transitOnFilter, setTransitOnFilter] = useState(false)

    const showhidefilter = () => {
        setIsActive((current) => !current)
        setTransitionEnabled((current) => !current)
        setTransitOnFilter(true)
    }

    const filterWidth = useBreakpointValue({base: '0', md: '0', lg: '20%'})

    /**************** power Reviews****************/
    useEffect(() => {
        if (productSearchResult?.hits) {
            const getRatings = async () => {
                const result = await getPowerReviewAPIKeys()
                if (!result) return
                if (result) {
                    await showTileRatings(result)
                }
            }
            getRatings()
        }
    }, [productSearchResult?.hits])

    /***************** Google Services ************/
    const {addEvent, addLayer, gaMeasurementID, gtmID} = useGoogleServices()
    useEffect(() => {
        if ((gaMeasurementID || gtmID) && productSearchResult?.hits) {
            const gsViewItemList = async () => {
                await viewItemList(
                    productSearchResult,
                    category,
                    gaMeasurementID,
                    gtmID,
                    addEvent,
                    addLayer
                )
            }
            gsViewItemList()
        }
    }, [productSearchResult?.hits])

    const {getcustomPreferencevalue} = useSiteCustomPreferences()
    const pwaProductLoadMethod = getcustomPreferencevalue('pwaProductLoadMethod')

    useEffect(() => {
        if (pwaProductLoadMethod === 'infiniteScroll' && productSearchResult?.hits?.length > 0) {
            setTiles(productSearchResult.hits)
        }
    }, [pwaProductLoadMethod, productSearchResult?.hits])

    useEffect(() => {
        if (pwaProductLoadMethod === 'infiniteScroll') {
            const handleScroll = () => {
                if (
                    !isFetchingRef.current &&
                    window.innerHeight + document.documentElement.scrollTop >=
                        document.documentElement.offsetHeight - 400
                ) {
                    isFetchingRef.current = true
                    setOffSetValue((prevOffset) => prevOffset + searchParams.limit)
                    setTimeout(() => {
                        isFetchingRef.current = false
                    }, 2000)
                }
            }
            window.addEventListener('scroll', handleScroll)
            return () => window.removeEventListener('scroll', handleScroll)
        }
    }, [pwaProductLoadMethod, searchParams.limit, offSetValue])

    return (
        <Box
            className="sf-product-list-page"
            data-testid="sf-product-list-page"
            layerStyle="page"
            paddingTop={{base: 5, lg: 8}}
            paddingBottom={{base: 5, lg: 8}}
            paddingX={{base: 2, md: 4, lg: 8}}
            {...rest}
        >
            <Helmet>
                <title>{category?.pageTitle ?? searchQuery}</title>
                <meta name="description" content={category?.pageDescription ?? searchQuery} />
                <meta name="keywords" content={category?.pageKeywords} />
                {productSearchResult?.pageMetaTags?.map(({id, value}) => {
                    return <meta name={id} content={value} key={id} />
                })}
            </Helmet>
            {showNoResults ? (
                <EmptySearchResults searchQuery={searchQuery} category={category} />
            ) : (
                <>
                    <AbovePageHeader />
                    <PageDesignerPromotionalBanner />
                    {/* Header */}
                    <Stack
                        display={{base: 'none', lg: 'flex'}}
                        direction="row"
                        justify="flex-start"
                        align="flex-start"
                        spacing={4}
                        marginBottom={6}
                    >
                        <Flex align="left" width="287px">
                            <Box>
                                <PageHeader
                                    searchQuery={searchQuery}
                                    category={category}
                                    productSearchResult={productSearchResult}
                                    isLoading={isLoading}
                                />
                            </Box>
                        </Flex>

                        <Box flex={1} paddingTop={'45px'}>
                            <SelectedRefinements
                                filters={productSearchResult?.refinements}
                                toggleFilter={toggleFilter}
                                handleReset={resetFilters}
                                selectedFilterValues={productSearchResult?.selectedRefinements}
                            />
                        </Box>
                    </Stack>

                    <Box display={{base: 'block', xl: 'none'}}>
                        <Stack spacing={6}>
                            <PageHeader
                                searchQuery={searchQuery}
                                category={category}
                                productSearchResult={productSearchResult}
                                isLoading={isLoading}
                            />
                            <Stack
                                display={{base: 'flex'}}
                                direction="row"
                                justify="flex-start"
                                align={['left', 'center']}
                                spacing={1}
                                height={12}
                                borderColor="gray.100"
                            >
                                <Flex>
                                    <Button
                                        fontSize="sm"
                                        variant="primary"
                                        marginRight={2}
                                        display="inline-flex"
                                        leftIcon={<FilterIcon boxSize={5} />}
                                        onClick={onOpen}
                                    >
                                        <FormattedMessage
                                            defaultMessage="Filter"
                                            id="product_list.button.filter"
                                        />
                                    </Button>
                                </Flex>
                                <Flex>
                                    <Button
                                        fontSize="sm"
                                        marginRight={2}
                                        variant="outline"
                                        display="inline-flex"
                                        rightIcon={<ChevronDownIcon boxSize={5} />}
                                        onClick={() => setSortOpen(true)}
                                    >
                                        {formatMessage(
                                            {
                                                id: 'product_list.button.sort_by',
                                                defaultMessage: 'Sort By: {sortOption}'
                                            },
                                            {
                                                sortOption: selectedSortingOptionLabel?.label
                                            }
                                        )}
                                    </Button>
                                </Flex>
                            </Stack>
                        </Stack>
                        <Box marginBottom={4}>
                            <SelectedRefinements
                                filters={productSearchResult?.refinements}
                                toggleFilter={toggleFilter}
                                handleReset={resetFilters}
                                selectedFilterValues={productSearchResult?.selectedRefinements}
                            />
                        </Box>
                    </Box>

                    <Box display={{base: 'none', xl: 'block'}}>
                        <Flex display="flex" justifyContent="space-between" mb="20px">
                            <Box>
                                <Button
                                    size="sm"
                                    fontSize="xs"
                                    variant="primary"
                                    marginRight={2}
                                    display="inline-flex"
                                    leftIcon={<FilterIcon boxSize={4} />}
                                    onClick={showhidefilter}
                                >
                                    <FormattedMessage
                                        defaultMessage="Filter"
                                        id="product_list.button.filter"
                                    />
                                </Button>
                            </Box>
                            <Box>
                                <Sort
                                    sortUrls={sortUrls}
                                    productSearchResult={productSearchResult}
                                    basePath={basePath}
                                />
                            </Box>
                        </Flex>
                    </Box>

                    <Flex gap={{base: 0, lg: 5}}>
                        <Box
                            style={{
                                width: hideFilter ? '0' : filterWidth,
                                opacity: hideFilter ? '0' : '1',
                                transition:
                                    isTransitionEnabled || transitOnFilter ? 'all 0.3s ease 0s' : ''
                            }}
                        >
                            <Stack display={{base: 'none', lg: 'flex'}}>
                                <Refinements
                                    isLoading={filtersLoading}
                                    toggleFilter={toggleFilter}
                                    filters={productSearchResult?.refinements}
                                    selectedFilters={searchParams.refine}
                                />
                            </Stack>
                        </Box>
                        <Box
                            style={{
                                width: '100%'
                            }}
                        >
                            <SimpleGrid
                                columns={[2, 2, 3, 3]}
                                spacingX={4}
                                spacingY={{base: 12, lg: 16}}
                            >
                                {isHydrated() &&
                                ((isRefetching && !isFetched) || !productSearchResult)
                                    ? new Array(searchParams.limit)
                                          .fill(0)
                                          .map((value, index) => (
                                              <ProductTileSkeleton key={index} />
                                          ))
                                    : (pwaProductLoadMethod === 'loadMore'
                                          ? productSearchResult?.hits
                                          : tiles
                                      )?.map((productSearchItem, index) => {
                                          const productId = productSearchItem.productId
                                          const isInWishlist =
                                              !!wishlist?.customerProductListItems?.find(
                                                  (item) => item.productId === productId
                                              )

                                          return (
                                              <ProductTile
                                                  zIndex={0}
                                                  data-testid={`sf-product-tile-${productSearchItem.productId}`}
                                                  key={productSearchItem.productId}
                                                  product={productSearchItem}
                                                  index={index}
                                                  enableFavourite={true}
                                                  isFavourite={isInWishlist}
                                                  isRefreshingData={isRefetching && isFetched}
                                                  imageViewType={PRODUCT_LIST_IMAGE_VIEW_TYPE}
                                                  selectableAttributeId={
                                                      PRODUCT_LIST_SELECTABLE_ATTRIBUTE_ID
                                                  }
                                                  aria-label={productSearchItem.productName}
                                                  onClick={() => {
                                                      if (searchQuery) {
                                                          einstein.sendClickSearch(
                                                              searchQuery,
                                                              productSearchItem
                                                          )
                                                      } else if (category) {
                                                          einstein.sendClickCategory(
                                                              category,
                                                              productSearchItem
                                                          )
                                                      }
                                                  }}
                                                  onFavouriteToggle={(isFavourite) => {
                                                      const action = isFavourite
                                                          ? addItemToWishlist
                                                          : removeItemFromWishlist
                                                      return action(productSearchItem)
                                                  }}
                                                  dynamicImageProps={{
                                                      widths: [
                                                          '50vw',
                                                          '50vw',
                                                          '20vw',
                                                          '20vw',
                                                          '25vw'
                                                      ]
                                                  }}
                                              />
                                          )
                                      })}
                                {pwaProductLoadMethod === 'infiniteScroll' ? (
                                    <AppendTiles
                                        offSetValue={offSetValue}
                                        setOffSetValue={setOffSetValue}
                                        searchParams={searchParams}
                                        setTiles={setTiles}
                                        setIsLoadMoreVisible={setIsLoadMoreVisible}
                                    />
                                ) : (
                                    pwaProductLoadMethod === 'loadMore' &&
                                    !isFilterSelected &&
                                    clickCount > 0 && (
                                        <AppendTiles
                                            key={clickCount}
                                            offSetValue={offSetValue}
                                            setOffSetValue={setOffSetValue}
                                            searchParams={searchParams}
                                            setTiles={setTiles}
                                            setIsLoadMoreVisible={setIsLoadMoreVisible}
                                        />
                                    )
                                )}
                                {/* slice is used to skip the initial loaded tiles */}
                                {!isFilterSelected &&
                                    tiles?.slice(offSetValue).map((tile, index) => {
                                        const productId = tile.productId
                                        const isInWishlist =
                                            !!wishlist?.customerProductListItems?.find(
                                                (item) => item.productId === productId
                                            )
                                        return (
                                            <ProductTile
                                                zIndex={0}
                                                data-testid={`sf-product-tile-${tile.productId}`}
                                                key={index + '-' + tile.productId}
                                                product={tile}
                                                index={index}
                                                enableFavourite={true}
                                                isFavourite={isInWishlist}
                                                imageViewType={PRODUCT_LIST_IMAGE_VIEW_TYPE}
                                                selectableAttributeId={
                                                    PRODUCT_LIST_SELECTABLE_ATTRIBUTE_ID
                                                }
                                                onClick={() => {
                                                    if (searchQuery) {
                                                        einstein.sendClickSearch(searchQuery, tile)
                                                    } else if (category) {
                                                        einstein.sendClickCategory(category, tile)
                                                    }
                                                }}
                                                onFavouriteToggle={(isFavourite) => {
                                                    const action = isFavourite
                                                        ? addItemToWishlist
                                                        : removeItemFromWishlist
                                                    return action(tile)
                                                }}
                                                dynamicImageProps={{
                                                    widths: ['50vw', '50vw', '20vw', '20vw', '25vw']
                                                }}
                                            />
                                        )
                                    })}
                            </SimpleGrid>
                            {pwaProductLoadMethod === 'infiniteScroll' &&
                                isLoadMoreVisible &&
                                productSearchResult?.total > tiles.length && (
                                    <Grid position="relative" width="100%" height="100px">
                                        <LoadingSpinner
                                            wrapperStyles={{
                                                background: 'none'
                                            }}
                                        />
                                    </Grid>
                                )}
                            {/* Footer */}
                            <Flex justifyContent="center" paddingTop={8}>
                                {/* <Pagination currentURL={basePath} urls={pageUrls} /> */}
                                {showLoadMore && pwaProductLoadMethod === 'loadMore' ? (
                                    <Box>
                                        <Button
                                            variant="primary"
                                            px={10}
                                            borderRadius={'3rem'}
                                            onClick={loadMore}
                                        >
                                            <FormattedMessage
                                                defaultMessage="Load More"
                                                id="product_list.button.get_more"
                                            />
                                        </Button>
                                    </Box>
                                ) : (
                                    <></>
                                )}

                                {/*
                                Our design doesn't call for a page size select. Show this element if you want
                                to add one to your design.
                                */}
                                <Select
                                    display="none"
                                    value={basePath}
                                    onChange={({target}) => {
                                        history.push(target.value)
                                    }}
                                >
                                    {limitUrls.map((href, index) => (
                                        <option key={href} value={href}>
                                            {DEFAULT_LIMIT_VALUES[index]}
                                        </option>
                                    ))}
                                </Select>
                            </Flex>
                        </Box>
                    </Flex>
                </>
            )}
            {/* Modal for filter options on mobile */}
            <Modal
                isOpen={isOpen}
                onClose={onClose}
                size="full"
                motionPreset="slideInBottom"
                scrollBehavior="inside"
            >
                <ModalOverlay />
                <ModalContent top={0} marginTop={0}>
                    <ModalHeader>
                        <Heading as="h1" fontWeight="bold" fontSize="2xl">
                            <FormattedMessage
                                defaultMessage="Filter"
                                id="product_list.modal.title.filter"
                            />
                        </Heading>
                    </ModalHeader>
                    <ModalCloseButton />
                    <ModalBody py={4}>
                        {filtersLoading && <LoadingSpinner />}
                        <Refinements
                            toggleFilter={toggleFilter}
                            filters={productSearchResult?.refinements}
                            selectedFilters={searchParams.refine}
                            itemsBefore={
                                category?.categories
                                    ? [
                                          <CategoryLinks
                                              key="itemsBefore"
                                              category={category}
                                              onSelect={onClose}
                                          />
                                      ]
                                    : undefined
                            }
                            excludedFilters={['cgid']}
                        />
                    </ModalBody>

                    <ModalFooter
                        // justify="space-between"
                        display="block"
                        width="full"
                        borderTop="1px solid"
                        borderColor="gray.100"
                        paddingBottom={10}
                    >
                        <Stack>
                            <Button width="full" onClick={onClose}>
                                {formatMessage(
                                    {
                                        id: 'product_list.modal.button.view_items',
                                        defaultMessage: 'View {prroductCount} items'
                                    },
                                    {
                                        prroductCount: productSearchResult?.total
                                    }
                                )}
                            </Button>
                            <Button width="full" variant="outline" onClick={resetFilters}>
                                <FormattedMessage
                                    defaultMessage="Clear Filters"
                                    id="product_list.modal.button.clear_filters"
                                />
                            </Button>
                        </Stack>
                    </ModalFooter>
                </ModalContent>
            </Modal>
            <Drawer
                placement="bottom"
                isOpen={sortOpen}
                onClose={() => setSortOpen(false)}
                size="sm"
                motionPreset="slideInBottom"
                scrollBehavior="inside"
                isFullHeight={false}
                height="50%"
            >
                <DrawerOverlay />
                <DrawerContent marginTop={0}>
                    <DrawerHeader boxShadow="none">
                        <Text fontWeight="bold" fontSize="2xl">
                            <FormattedMessage
                                defaultMessage="Sort By"
                                id="product_list.drawer.title.sort_by"
                            />
                        </Text>
                    </DrawerHeader>
                    <DrawerCloseButton />
                    <DrawerBody>
                        {sortUrls.map((href, idx) => (
                            <Button
                                width="full"
                                onClick={() => {
                                    setSortOpen(false)
                                    history.push(href)
                                }}
                                fontSize={'md'}
                                key={idx}
                                marginTop={0}
                                variant="menu-link"
                            >
                                <Text
                                    as={
                                        selectedSortingOptionLabel?.label ===
                                            productSearchResult?.sortingOptions[idx]?.label && 'u'
                                    }
                                >
                                    {productSearchResult?.sortingOptions[idx]?.label}
                                </Text>
                            </Button>
                        ))}
                    </DrawerBody>
                </DrawerContent>
            </Drawer>
        </Box>
    )
}

export default CategoryContent

const Sort = ({sortUrls, productSearchResult, basePath, ...otherProps}) => {
    const intl = useIntl()
    const history = useHistory()

    return (
        <FormControl
            aria-label={intl.formatMessage({
                id: 'product_list.drawer.title.sort_by',
                defaultMessage: 'Sort By'
            })}
            data-testid="sf-product-list-sort"
            id="page_sort"
            width="auto"
            {...otherProps}
        >
            <Select
                aria-label="Sort options"
                value={basePath.replace(/(offset)=(\d+)/i, '$1=0')}
                onChange={({target}) => {
                    history.push(target.value)
                }}
                height={11}
                width="240px"
                color={'black'}
                bgColor={'white'}
            >
                {sortUrls.map((href, index) => (
                    <option key={href} value={href}>
                        {intl.formatMessage(
                            {
                                id: 'product_list.select.sort_by',
                                defaultMessage: 'Sort By: {sortOption}'
                            },
                            {
                                sortOption: productSearchResult?.sortingOptions[index]?.label
                            }
                        )}
                    </option>
                ))}
            </Select>
        </FormControl>
    )
}

Sort.propTypes = {
    sortUrls: PropTypes.array,
    productSearchResult: PropTypes.object,
    basePath: PropTypes.string
}
