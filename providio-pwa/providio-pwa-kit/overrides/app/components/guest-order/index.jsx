import React from 'react'
import {
    Box,
    Text,
    Stack,
    FormControl,
    FormLabel,
    Input,
    FormErrorMessage,
    Button
} from '@chakra-ui/react'
import {useForm, Controller} from 'react-hook-form'
import {useIntl} from 'react-intl'
import useNavigation from '@salesforce/retail-react-app/app/hooks/use-navigation'
import useOrderLookupFields from '../forms/use-order-lookup-fields'

export default function GuestOrder() {
    const navigate = useNavigation()
    const {formatMessage} = useIntl()
    const form = useForm({
        defaultValues: {
            orderNumber: '',
            orderEmail: '',
            billingPostalCode: ''
        }
    })
    const {handleSubmit, control} = form
    const fields = useOrderLookupFields({form})

    const onSubmit = (params) => {
        navigate(`/guest/order/${params.orderNumber}`, 'push', {
            orderEmail: params.orderEmail,
            billingPostalCode: params.billingPostalCode
        })
    }

    return (
        <Box
            maxW="500px"
            mx="auto"
            mt={10}
            mb={15}
            p={6}
            borderWidth={1}
            borderRadius="md"
            boxShadow="sm"
            bg="#f3f3f3"
            color="gray.900"
        >
            <Text fontSize="2xl" fontWeight="semibold" mb={4}>
                {formatMessage({id: 'guestOrder.title', defaultMessage: 'Check order'})}
            </Text>
            <Text fontSize="md" mb={6}>
                {formatMessage({
                    id: 'guestOrder.description',
                    defaultMessage:
                        'See your order even if you are not a registered user. Enter the order number and the billing address ZIP code.'
                })}
            </Text>

            <form onSubmit={handleSubmit(onSubmit)}>
                <Stack spacing={5}>
                    {Object.values(fields).map((field) => (
                        <FormControl key={field.name} isInvalid={!!field.error} isRequired>
                            <FormLabel>{field.label}</FormLabel>
                            <Controller
                                name={field.name}
                                control={control}
                                rules={field.rules}
                                render={({field: controllerField}) => (
                                    <Input
                                        {...controllerField}
                                        type={field.type}
                                        placeholder={field.placeholder}
                                        autoComplete={field.autoComplete || 'off'}
                                    />
                                )}
                            />
                            <FormErrorMessage>{field.error?.message}</FormErrorMessage>
                        </FormControl>
                    ))}

                    <Button
                        type="submit"
                        colorScheme="yellow"
                        size="lg"
                        fontWeight="bold"
                        width="full"
                    >
                        {formatMessage({
                            id: 'guestOrder.submit',
                            defaultMessage: 'CHECK STATUS'
                        })}
                    </Button>
                </Stack>
            </form>
        </Box>
    )
}
