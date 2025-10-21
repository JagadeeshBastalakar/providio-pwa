/** Script provides XML with error;
 */

 /** @param {String} errTxt - text to be displayed in error
  *  @returns {XML};
  */
function create(errTxt) {
    var error = new XML();
    error = <error><errortext>{errTxt}</errortext></error>;
    return error;
}

module.exports = {
    create: create
}