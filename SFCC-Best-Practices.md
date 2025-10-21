# Coding Standards for development and pull request review
1. Follow the file naming convetions properly.
    * **Controller** : Pascal case (first letter of the file should be upper case and no space between the words)  
    * Scripts and other files: camel Case(first leter will be small and remainig words first letter will be uppercase and no space between the words.)

2. Add jsdoc with proper details if you are creating any new controllers, models, helper or extending. So that it will be easir to understand in future.

3. Please do not use inline css.

4. Please do not use **isscript** tag in isml.
    
5. Try to not overide or replace base controllers, helpers or models in the custome cartridges because if you want to take any recent changes from base repo then it will not work or impact.

6. Please check the log files, before pushing the code to repo so that you can avaoid error logs.

7. Please follow the **Modular Code Structure**:
   * Implement code in a modular, reusable and understandable manner. While developing or performing code review activities pay attention to usage of libraries, utility methods, cartridges, and common functions.
   * Follow the DRY (Don’t Repeat Yourself) programming principle and don’t duplicate built-in / custom functions in templates and scripts. While developing or performing code review activities pay attention on template files; ensure that they are using the <is functions and not using JS libraries to implement the required UI
   * While designing code, make sure to consider future code evolutions and that refactoring of code will not be required. Avoid SFRA controller overrides. E.g. organize code into prepend, append and replace controllers methods; re-used functions are factored into helper classes.
 
8. Follow the **Error and Exceptional handling** :
    * Develop with adequate error handling (e.g. try-catch for scripts).While developing or performing code review activities cross check code, error logs, and evaluating against best practices; e.g. validations.
    * Returns from dw API are almost correct unless there are Business Logic Exceptions.
    * Determine if there are Business Requirements to handle edge cases apart from technical exceptions.
    * Developer with unhandled pipelet errors, graceful exit conditions with messaging in mind. Best practice is that transactions should always be encapsulated with try-catches

9. Try to avoid using **session variables** and not store below details on session variable:
    * Private data
    * Name
    * Email
    * National ID
    * Payment data
    * Credit Card Number
 
 10. Please follow the Web Serivce Framework standards and its time out handling features.

 11. Please do not process or update large data in storefront intsead use Job framework.
 
 12. Handle proper cahcing techniques for storefront pages and also always enable cache in development instance not on stage instance.
 
 13. Please do not do direct changes in prod instaed use Data replication method to update data on prod. 
 
 14. Do not run search index on prod instaed you can replicate search indexing from stage to prod.
 
 15. Maintain proper 401, 404 and mentianance error pages.
 
 16. **OnRequest & OnSession Hooks**:
     * OnRequest & OnSession Hooks called every time, hence we need to make sure that expensive logic has not been included into them. Limit expensive (> 10 ms) custom        server logic on OnSession and OnRequest controllers. (Needed only one time at the start of a code review).

 17. **Localization**:
     * Ensure no hardcoding of text & usage of resource bundles are evident.
     * Separate code and localisable assets using resource / property files. 
     * Leverage native platform capability: Templates are separated into different locales with folders name as per the locale. Localized templates are sorted within.      * Resource properties have file names that are appended with the locale code.
   
 18. **Closing IO Objects**:
      * Make sure that all initialized Readers and Writers are being closed. 
      * Stream close() must be in finally blocks to ensure they are always executed. 
      * Pay attention that all **SeekableIterators** are closed when done OR ensure all elements have been fetched.
  
  19. Make sure that <isactivedatahead> and <isobject> tags have not been removed and are in the correct places so that Active Merchandising data collection will work.
   
  20. Please use Code Profiler to performance degradation because of your changes.
  
  21. **Code Compliance**: 
      * Don’t use any deprecated APIs. Don’t introduce any quota violations. 
      * Always ensure no enforced quota violations are reported and that Quota Dashboard alerts have been subscribed by all site admins (STG and PROD).
      * Don’t introduce error logs. Exceptions to look out for:
         * ServiceException
         * Timeouts
         * Optimistic Locking
 

# **Development Guidelines and Limitations**
1. **Video Support**:
    1. Video files are limited to _20MB_.

    2. Video files up to 20MB are cached. Video files greater than 20MB are not cached, but delivered in streaming mode, which degrades performance. 
       B2C Commerce doesn't support streaming video of any kind, because sfcc does not have a ***streaming server***.

    3. B2C Commerce supports download and play video; such as **Flash**, **Windows Media** and **QuickTime**. 
       For high-traffic storefront pages, the recommended storefront implementation approach is to only download the container as part of initial page rendering, 
       and subsequently download the video only upon user action (when they press play). For example, don't auto-download or auto-play as part of initial page rendering.

    4. For heavy-use of real streaming media, or a high-volume of download and play videos (or files greater than 20MB), we recommend that you use a specialty provider          (such as Akamai) to deliver this type of content. 
       _For example_, the recommended storefront implementation approach is to use the absolute URL to the separately hosted rich media.

    5. B2C Commerce supports these formats:
       * video/ogg .ogv
       * video/webm .webm
       * video/mp4 .mp4

2. **Email Support**:
    * Emails are limited to 3MB.

    * After sending an email via B2C Commerce, you might receive an error in the logs that looks like this, indicating that your email message is too large:
      `[2008-02-14 12:04:33.096 GMT] error - blade0-0.mon.demandware.net ES1 appserver - core - - - "pool-2-thread-1" 
      (-) exception occurred com.sun.mail.smtp.SMTPSendFailedException: 552 Error: message too large.`
    
    * **Solution**:  B2C Commerce supports FTP, which has a much higher limit (100MB) for large files.

3.  **Template Support**:
    * Templates are limited to _10MB_.
    * If the generated output of an ISML template exceeds 10 MB, the page processing is canceled with the Exception Page size limit of 10 MB exceeded. This applies to       Storefront as well as Business Manager ISML templates. The limit of 10MB should help prevent out of memory errors. 
      It will also increase the speed of the  Storefront and of Business Manager.
    * Exceeding the 10 MB limit in the following configurations, is know to return the error exception.
        * Large number of images configured on a product.
        * Excess content added in slot content configurations.
     * `Tip: To decrease generated response data, set a limit for the search results, use keywords, and don't load all the data.`

4.  **B2C Commerce Script Timeout**: The default B2C Commerce script timeout is ***30 seconds***.

5.  **Quotas**:
    * B2C Commerce is designed to be used as an online ecommerce system. Certain constraints and limits were set during its design and implementation to accommodate this, as follows:
        * Memory usage
        * Resource consumption
        * API calls
        * Number of business objects


