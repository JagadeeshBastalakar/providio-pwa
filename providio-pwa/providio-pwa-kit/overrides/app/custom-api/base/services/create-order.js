import {ApiClient} from '../api'

export class CreateOrderService {
    baseUrl = '/create-order'
    apiClient = null

    constructor(token, site) {
        this.apiClient = new ApiClient(this.baseUrl, token, site)
    }

    async createOrder(usid, basketId) {
        const res = await this.apiClient.post({
            body: JSON.stringify({
                basketId
            }),
            headers: {
                usid: usid
            }
        })
        if (res.status >= 300) {
            throw new Error(res)
        } else {
            return await res.json()
        }
    }
}
