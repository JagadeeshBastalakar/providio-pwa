# Providio - SFCC Reference Aplication by ETG (SFRA)

This is a repository for the ETG Providio Storefront Reference application.

Providio Storefront Application has a base cartridge (`etg-providio`) provided by ETG that is never directly customized or edited. Instead, customization cartridges are layered on top of the base cartridge. This change is intended to allow for easier adoption of new features and bug fixes.

## Release version
```bash
Tag: v23.6.1
Branch: master
```

## Node version

Download & install nodejs [18.19.0](https://nodejs.org/download/release/v18.19.0/)

## Submodule initialization and cloning
Navigate to submodule folder and run the below command, it will clone the submodule code
```bash
git submodule update --init
```

## Installation/Build Commands

Navigate to each submodule cartridge & run the following commands where it's necessary:

```bash
npm install
npm run compile:scss
npm run compile:js
```
## Branching

> **Master:** 
This is the main branch. 
*Do not commit any code directly in the master branch instead create a PR & merge it.* 
This branch needs to be updated with the development branch once production release completes.

> **Development:** *Do not commit any code directly in the development branch instead create a PR & merge it.* This branch needs to be updated with the release branch once all the tickets in the release are confirmed.

> **Release Branch:** *Do not commit any code directly in the development branch instead create a PR & merge it.* PR needs to be created from local(ticket branch) to release branch.

> **Ticket branch:** This is your local branch which needs to be created for each ticket. All the code changes with respect to ticket should be commited in this branch & *create a PR to release branch*.

## Branch naming conventions
Need to follow the blow branch naming conventions mandatoraly
> **Feature branches:** feature/PV-{ticket-number}

> **Bugfix branches:** bugfix/PV-{ticket-number}

> **Release branches:** release/PV-{version}

> **Hotfix branches:** hotfix/PV-{version}


## Below are the integration are implemented as part of providio:

#### Payments:
```bash
Briantree Payments
Salesforce Payments
Stripe Payments
Cybersource Payments
```

#### Tax:
```bash
AvaTax
TaxJar
```

#### BNPL:
```bash
Affirm
Sezzle
```

#### Subscriptions:
```bash
Ordergroove
```

#### Imaging:
```bash
DIS
```

#### Video:
```bash
Videoly
```

#### Email:
```bash
SFMC
Listrak
```

#### Analytics:
```bash
GTM
Google Analytics
```

#### Reviews:
```bash
Power Reviews
Bazaarvoice
```
