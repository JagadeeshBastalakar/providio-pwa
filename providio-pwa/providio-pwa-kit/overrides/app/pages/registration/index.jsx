/*
 * Copyright (c) 2021, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */

import React, {useEffect} from 'react'
import PropTypes from 'prop-types'
import {useIntl, defineMessage} from 'react-intl'
import {Box, Container} from '@salesforce/retail-react-app/app/components/shared/ui'
import {AuthHelpers, useAuthHelper, useCustomerType} from '@salesforce/commerce-sdk-react'
import {useForm} from 'react-hook-form'
import {useLocation} from 'react-router-dom'
import Seo from '@salesforce/retail-react-app/app/components/seo'
import RegisterForm from '../../components/register'
import useNavigation from '@salesforce/retail-react-app/app/hooks/use-navigation'
import useEinstein from '@salesforce/retail-react-app/app/hooks/use-einstein'
import useDatacloud from '@salesforce/retail-react-app/app/hooks/use-datacloud'
import logger from '@salesforce/retail-react-app/app/utils/logger-instance'

// Sfmc
import {SfmcAccountCreationPayload} from '../../utils/sfmc-utils'
import {sendSfmcEmail as sendSfmcAccountCreationEmail} from '../../custom-api/sfmc/services/sfmc-api-handler'

const REGISTARTION_EXISTING_CUSTOMER_ERROR = defineMessage({
    defaultMessage: 'Already have an account?',
    id: 'register_form.message.already_have_account'
})

const Registration = () => {
    const {formatMessage} = useIntl()
    const navigate = useNavigation()
    const {isRegistered} = useCustomerType()
    const form = useForm()
    const einstein = useEinstein()
    const datacloud = useDatacloud()
    const {pathname} = useLocation()
    const register = useAuthHelper(AuthHelpers.Register)

    const submitForm = async (data) => {
        const body = {
            customer: {
                firstName: data.firstName,
                lastName: data.lastName,
                email: data.email,
                login: data.email,
                phoneHome: data.phone
            },
            password: data.password
        }

        try {
            await register.mutateAsync(body, {})
            const accountPayload = await SfmcAccountCreationPayload(data)
            const emailResponse = await sendSfmcAccountCreationEmail(accountPayload)
            if (!emailResponse) {
                logger.error('Sfmc Account Creation email Error', {
                    namespace: 'sfmc.accountCreation.emailError'
                })
            }
        } catch (e) {
            form.setError('global', {
                type: 'manual',
                message: formatMessage(REGISTARTION_EXISTING_CUSTOMER_ERROR)
            })
        }
    }

    useEffect(() => {
        if (isRegistered) {
            navigate('/account')
        }
    }, [isRegistered])

    /**************** Einstein ****************/
    useEffect(() => {
        einstein.sendViewPage(pathname)
        datacloud.sendViewPage(pathname)
    }, [])

    return (
        <Box
            data-testid="registration-page"
            bg="gray.50"
            py={[8, 16]}
            className="page-color-inverted-theme"
        >
            <Seo title="Registration" description="Customer sign up" />
            <Container
                paddingTop={16}
                width={['100%', '407px']}
                bg="white"
                paddingBottom={14}
                marginTop={8}
                marginBottom={8}
                borderRadius="base"
            >
                <RegisterForm
                    submitForm={submitForm}
                    form={form}
                    clickSignIn={() => navigate('/login')}
                />
            </Container>
        </Box>
    )
}

Registration.getTemplateName = () => 'registration'

Registration.propTypes = {
    match: PropTypes.object
}

export default Registration
