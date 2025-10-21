const shell = require('shelljs');
const path = require('path');
const fs = require('fs');

const glob = require('glob');
const moment = require('moment');
const zip = require('bestzip');
const sfcc = require('sfcc-ci');

const chalk = require('chalk');
const chalkerror = chalk.bold.red;
const chalksuccess = chalk.bold.green;

// get the arguments passed to the node.js process when run in the command line
const yargs = require('yargs/yargs');
const yargHelpers = require('yargs/helpers');
const options = yargs(yargHelpers.hideBin(process.argv)).argv;

// checks if dw.json file exists or not
function checkForDwJson() {
    return fs.existsSync('./dw.json');
}

// returns dw.json file
function getDwJson() {
    if (checkForDwJson()) {
        return require('./dw.json');
    } else {
        console.error(chalkerror('dw.json is missing!'));
        process.exit(1);
    }
}

// returns p12 file location
function getP12FileLocation() {
    let pl2Files = shell.ls(path.join(process.cwd(), './*.p12'));
    if (pl2Files.length > 0) {
        //fs.readFileSync(pl2Files[0])
        return pl2Files[0];
    } else {
        console.error(chalkerror('P12 is missing!'));
        process.exit(1);
    }
}

function installAndCompileDependencies() {
    // Install SFCC CI
    shell.exec('cd ../submodules/sfcc-ci && npm install && npm link');

    // Install sgmf-scripts
    shell.exec('cd ../submodules/sgmf-scripts && npm install && npm link');

    // Compilation of CSS & JS files for the cartridge storefront-reference-architecture
    shell.exec('cd ../submodules/storefront-reference-architecture && npm install && npm run build');

    // Compilation of CSS & JS files for the cartridge plugin_wishlists
    shell.exec('cd ../submodules/plugin_wishlists && npm install && npm run build');

    // Compilation of CSS & JS files for the cartridge link_stripe
    shell.exec('cd ../submodules/link_stripe && npm install && npm run compile:js');

    // Compilation of CSS & JS files for the cartridge plugin_commercepayments
    shell.exec('cd ../submodules/plugin_commercepayments && npm install && npm run build');

    // Compilation of CSS & JS files for the cartridge link_ordergroove
    shell.exec('cd ../submodules/link_ordergroove && npm install && npm run compile:js');

    // Compilation of CSS & JS files for the cartridge adyen
    shell.exec('cd ../submodules/adyen-salesforce-commerce-cloud-main && npm install && npm run build');

    // Compilation of CSS & JS files for the cartridge plugin_commercepayments
    shell.exec('cd ../submodules/int_shiprocket && npm install && npm run build');

    // Compilation of CSS & JS files for the cartridge plugin_googleservices
    shell.exec('cd ../providio/plugin_googleservices && npm install && npm run build');

    // Compilation of CSS & JS files for the cartridge plugin_google_analytics
    shell.exec('cd ../providio/plugin_google_analytics && npm install && npm run build');

    // Compilation of CSS & JS files for the cartridge plugin_giftcertificate
    shell.exec('cd ../providio/plugin_giftcertificate && npm install && npm run build');

    // Compilation of CSS & JS files for the cartridge multicountries
    shell.exec('cd ../providio/multicountries && npm install && npm run compile:js');

    // Compilation of CSS & JS files for the cartridge app_pd
    shell.exec('cd ../providio/app_pd && npm install && npm run build');

    // Compilation of CSS & JS files for the cartridge app_providio
    shell.exec('cd ../providio/app_providio && npm install && npm run build');

    // Compilation of CSS & JS files for the cartridge int_razorpay
    shell.exec('cd ../submodules/int_razorpay && npm install && npm run build');

}

function copyCartridges(options) {
    if (options.copyAllCartridges) {
        shell.cp('-R', '../*/cartridges/*', options.buildDirectory);
        shell.cp('-R', '../etg-providio/*/*/cartridges/*', options.buildDirectory);
    } else {
        // return if dw.json file doesn't exists
        if (!checkForDwJson()) {
            console.error(chalkerror('Could not find dw.json file at the root of the project.'));
            process.exit(1);
        }

        var dwJson = getDwJson(); // get dw.json file
        var cartridgesToDeploy = dwJson.cartridge; // get the list of cartridges needs to be deployed from dw.json

        // fetch all project specific cartridges
        var allCartridges1 = glob('../providio/*/cartridges/*', {
            sync: true
        });

        // fetch all submdoule cartridges
        var allCartridges2 = glob('../submodules/*/cartridges/*', {
            sync: true
        });

        // combine all cartridges in one array
        var allCartridges = allCartridges1.concat(allCartridges2);
        //allCartridges = allCartridges.concat(allCartridges3);

        //console.log(allCartridges);

        // filter the required cartridges & add to build directory
        allCartridges.forEach(cartridgePath => {
            var cartridgeName = path.basename(cartridgePath);
            if (cartridgesToDeploy.indexOf(cartridgeName) > -1) {
                console.log(chalk.blue('Copying cartridge', cartridgeName));
                shell.cp('-R', cartridgePath, options.buildDirectory);
            }
        });
    }
}

function archiveAndDeploy(options) {
    zip({
        source: options.buildName,
        destination: options.archive
    }).then(function () {
        console.log(chalksuccess('zip done!'));
        sfccDeploy(options);
    }).catch(function (err) {
        console.error(chalkerror(err.stack));
        process.exit(1);
    });
}

function sfccDeploy(options) {
    sfcc.auth.auth(options.clientId, options.clientSecret, function (err, token) {
        if (!err && token) {
            console.log(chalksuccess('Authentication succeeded. Token is', token));
            options.token = token;
            sfccDeployCode(options);
        } else {
            console.error(chalkerror('Error in client authentication %s.', err.stack));
            process.exit(1);
        }
    });
}

function sfccDeployCode(options) {
    if (options.certInstance && options.environment == 'staging') {
        sfcc.code.deploy(options.certInstance, options.archive, options.token, {
            pfx: getP12FileLocation(),
            passphrase: options.p12Password
        }, function (err, code_version) {
            if (!err && code_version) {
                console.log(chalksuccess('Code deployment succeeded. Code version is', code_version));
                options.codeVersion = code_version;
                sfccActivateCode(options);
            } else {
                console.error(chalkerror('Error in deploying code version %s.', err));
                process.exit(1);
            }
        });
    } else {
        sfcc.code.deploy(options.instance, options.archive, options.token, {}, function (err, code_version) {
            if (!err && code_version) {
                console.log(chalksuccess('Code deployment succeeded. Code version is', code_version));
                options.codeVersion = code_version;
                sfccActivateCode(options);
            } else {
                console.error(chalkerror('Error in deploying code version %s.', err.stack));
                process.exit(1);
            }
        });
    }
}

function sfccActivateCode(options) {
    sfcc.code.activate(options.instance, options.codeVersion, options.token, function (err) {
        if (!err) {
            console.log(chalksuccess('Code version %s successfully activated!.', options.codeVersion));
            console.log(chalksuccess('Build completed!.'));
            process.exit(0);
        } else {
            console.error(chalkerror('Error in activation code version %s.', err.stack));
            process.exit(1);
        }
    });
}

// upload cartridge
function build(options) {
    // generate build name(code version name) is not passed in parameter
    console.log(chalksuccess('build = ', options.buildName))
    if (!options.buildName) {
        var currentDate = moment().format('YYYY-MM-DD-HH-mm');
        options.buildName = 'build_' + currentDate;
    }

    options.buildDirectory = '../build/' + options.buildName;
    options.archive = options.buildName + '.zip';
    options.copyAllCartridges = false;

    // create build directory. All the cartrides that needs to be deployed are stored here.
    shell.mkdir('-p', options.buildDirectory);

    // Install all dependicies & compile css & Js
    installAndCompileDependencies();

    // copy only the required cartridges to build directory
    copyCartridges(options);

    // zip the build directory & deploy
    archiveAndDeploy(options);
}

// run build
build(options);
