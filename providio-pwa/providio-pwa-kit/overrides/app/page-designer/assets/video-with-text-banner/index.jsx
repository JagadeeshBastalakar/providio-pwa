/*
 * Copyright (c) 2023, Salesforce, Inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import React, {useState, useEffect} from 'react'
import PropTypes from 'prop-types'
import {
    Box,
    Text,
    Flex,
    Heading,
    Spacer,
    Button
} from '@salesforce/retail-react-app/app/components/shared/ui'
import ReactPlayer from 'react-player'
import {HideOnDesktop, HideOnMobile} from '@salesforce/retail-react-app/app/components/responsive'

/*
 * Video with text Banner Component.
 */

export const VideoWithTextBanner = ({
    videoUrl,
    image,
    imageAltText,
    imageLink,
    backgroundColor,
    textColor,
    heading,
    subHeading,
    buttonText,
    buttonUrl
}) => {
    const [isClient, setIsClient] = useState(false)

    useEffect(() => {
        setIsClient(true)
    }, [])

    return (
        <>
            <Flex
                pt={'40px'}
                height={{base: '250px', lg: '400px'}}
                direction={{base: 'column', lg: 'row'}}
            >
                <Box flex={{base: '100%', lg: '42%'}}>
                    {isClient && (
                        <ReactPlayer
                            url={videoUrl}
                            loop={true}
                            muted={true}
                            controls={true}
                            width="100%"
                            height="100%"
                        />
                    )}
                </Box>
                <Spacer />
                <HideOnMobile>
                    <Box flex={{base: '100%', lg: '57%'}}>
                        {image || backgroundColor ? (
                            image ? (
                                <Box>
                                    <a href={imageLink}>
                                        <img src={image.url} alt={imageAltText} />
                                    </a>
                                </Box>
                            ) : (
                                <Box bg={backgroundColor} height="100%" pos="relative">
                                    <Box
                                        color={textColor}
                                        w="250px"
                                        pos="absolute"
                                        top="50%"
                                        left="8%"
                                        zIndex={1}
                                        transform={'translateY(-50%)'}
                                    >
                                        <Heading as="h2" size="xl">
                                            {heading}
                                        </Heading>
                                        <Text>{subHeading}</Text>
                                        {buttonText && (
                                            <Button
                                                as="a"
                                                href={buttonUrl}
                                                size="lg"
                                                bg="rgba(255, 255, 255, 0.1)"
                                                mt={4}
                                                border="1px"
                                                borderColor={textColor}
                                            >
                                                {buttonText}
                                            </Button>
                                        )}
                                    </Box>
                                </Box>
                            )
                        ) : (
                            <></>
                        )}
                    </Box>
                </HideOnMobile>
            </Flex>
            <HideOnDesktop>
                <Box flex={{base: '100%', lg: '57%'}} paddingTop={{base: '25px'}}>
                    {image || backgroundColor ? (
                        image ? (
                            <Box>
                                <a href={imageLink}>
                                    <img src={image.url} alt={imageAltText} />
                                </a>
                            </Box>
                        ) : (
                            <Box bg={backgroundColor} height="100%" pos="relative">
                                <Box
                                    color={textColor}
                                    w="250px"
                                    pos="absolute"
                                    top="50%"
                                    left="8%"
                                    zIndex={1}
                                    transform={'translateY(-50%)'}
                                >
                                    <Heading as="h2" size="xl">
                                        {heading}
                                    </Heading>
                                    <Text>{subHeading}</Text>
                                    {buttonText && (
                                        <Button
                                            href={buttonUrl}
                                            size="lg"
                                            bg="rgba(255, 255, 255, 0.1)"
                                            mt={4}
                                            border="1px"
                                            borderColor={textColor}
                                        >
                                            {buttonText}
                                        </Button>
                                    )}
                                </Box>
                            </Box>
                        )
                    ) : (
                        <></>
                    )}
                </Box>
            </HideOnDesktop>
        </>
    )
}

VideoWithTextBanner.propTypes = {
    videoUrl: PropTypes.string,
    image: PropTypes.shape({
        _type: PropTypes.string,
        focalPoint: PropTypes.shape({
            _type: PropTypes.string,
            x: PropTypes.number,
            y: PropTypes.number
        }),
        metaData: PropTypes.shape({
            _type: PropTypes.string,
            height: PropTypes.number,
            width: PropTypes.number
        }),
        url: PropTypes.string,
        src: PropTypes.string || PropTypes.object
    }),
    imageAltText: PropTypes.string,
    imageLink: PropTypes.string,
    backgroundColor: PropTypes.string,
    textColor: PropTypes.string,
    heading: PropTypes.string,
    subHeading: PropTypes.string,
    buttonText: PropTypes.string,
    buttonUrl: PropTypes.string
}

export default VideoWithTextBanner
