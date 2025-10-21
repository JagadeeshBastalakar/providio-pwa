# Conversational Commerce

Leverage the power of generative AI and learning language models to inform, empower, and assist shoppers throughout their discovery, purchase, and support journeys. With Conversational Commerce you can bridge the gap between in-store and online shopping experiences, transforming your shopper's tedious process of multiple clicks into simple conversational interactions. Through conversation, customers can engage with Conversational Commerce within the commerce storefront, or across various conversational channels.

## Table of Contents

-   [Get Started](#get-started)
    -   [Install Dependencies and Upload Cartridges](#install-dependencies-and-upload-cartridges)
    -   [Update Site Cartridge Path(s)](#update-site-cartridge-paths)
    -   [Import Custom Metadata](#import-custom-metadata)
    -   [Configure OCAPI Permissions](#configure-ocapi-permissions)
        -   [Configure Shop API](#configure-shop-api)

## Get Started

The plugin contains one cartridge:

1. plugin_conversational_commerce

The `plugin_conversational_commerce` contains the following conversational commerce features:

1. `custom-attribute-definition` for integrating an embedded service deployment
2. `app.template.afterFooter` hook integrating the bot via an embedded service deployment
3. `dw.ocapi.shop.product_search.modifyGETResponse` custom hook that modifies the product search response to include the Product Detail Page URL (available in Winter 25)

### Install Dependencies and Upload Cartridges

1. Clone this repository. The name of the top-level directory should be `plugin_conversational_commerce`
2. From the `plugin_conversational_commerce` directory, run `npm install` to install package dependencies
3. Create a `dw.json` file in the `plugin_conversational_commerce` directory

    ```json
    {
        "hostname": "<HOST>.salesforce.com",
        "username": "<USERNAME>",
        "password": "<WEBDAV_ACCESS_KEY>",
        "code-version": "<CODE_VERSION>"
    }
    ```

4. From the `plugin_conversational_commerce` directory, run `npm run uploadCartridge`

> For more information on uploading the cartridge, see the following topic: [Upload Code for SFRA](https://developer.salesforce.com/docs/commerce/sfra/guide/b2c-build-sfra.html).

### Update Site Cartridge Path(s)

The cartridge requires the `app_storefront_base` cartridge from [Storefront Reference Architecture](https://github.com/salesforceCommerceCloud/storefront-reference-architecture).

To update your site cartridge path:

1. Log in to Business Manager.
2. Go to **Administration** > **Sites** > **Manage Sites**.
3. Select the site where you want to use this cartridge. Example site identifier: `RefArch`.
4. Click the **Settings** tab.
5. In the **Cartridges** field, add the new cartridge path: `plugin_conversational_commerce`. It must be added _before_ the path for `app_storefront_base`. Example path: `plugin_conversational_commerce:app_storefront_base`
6. Click **Apply**

### Import Custom Metadata

1. Zip the [site_import_conversational_commerce](./site_import_conversational_commerce) folder by running `npm run siteimport:zip` from the root of the repo (or manually zip the folder)
2. Log in to Business Manager
3. Go to **Administration** > **Site Development** > **Site Import & Export**
4. Click **Browse**
5. Select the `site_import_conversational_commerce.zip` file from the root of the repo
6. Click **Upload**
7. Select `instance/site_import_conversational_commerce.zip`
8. Click **Import**
9. Click **OK**

> NOTE: If you experience any issues zipping the `site_import_conversational_commerce` site import directory, you can import the metadata file manually via the regular metadata import by following the steps below:

1. Go to **Administration** > **Site Development** > **Import & Export**
2. Click the **Upload** link
3. Click **Browse**
4. Select the [site_import_conversational_commerce/meta/custom-objecttype-definitions-conversational_commerce.xml](./site_import_conversational_commerce/meta/custom-objecttype-definitions-conversational_commerce.xml) file
5. Click **Upload**
6. Click **Back <<**
7. Click the **Import** link
8. Select `custom-objecttype-definitions-conversational_commerce.xml`
9. Click **Next >>**
10. Click **Import**
11. Click **OK**

### Configure OCAPI Permissions

#### Configure Shop API

1. Log in to Business Manager
2. Go to **Administration** > **Site Development** > **Open Commerce API Settings**
3. Select **Type**: `Shop`
4. Select **Context**: `Global`
5. Update the **Shop API** settings as follows:

```json
{
    "_v": "24.5",
    "clients": [
        {
            "client_id": "<YOUR-CLIENT-ID-HERE>",
            "resources": [
                {
                    "resource_id": "/order_search",
                    "methods": ["post"],
                    "read_attributes": "(**)",
                    "write_attributes": "(**)"
                },
                {
                    "resource_id": "/product_search",
                    "methods": ["get"],
                    "read_attributes": "(**)",
                    "write_attributes": "(**)"
                },
                {
                    "resource_id": "/products/(*)",
                    "methods": ["get"],
                    "read_attributes": "(**)",
                    "write_attributes": "(**)"
                }
            ]
        }
    ]
}
```
