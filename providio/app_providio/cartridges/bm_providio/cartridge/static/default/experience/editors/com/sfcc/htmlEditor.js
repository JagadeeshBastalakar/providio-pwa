(() => {
    /** The main Editor element to be tinkered with */
    var rootEditorElement;

    // Plugin default options
    var defaultOptions = {
    };

    function buildLinkDropdown(editorInstance) {
        return [
            _linkBuilderBtnAdd(editorInstance),
            _linkBuilderBtnRemove(editorInstance)
        ];
    }

    function _linkBuilderBtnAdd(editorInstance) {
        editorInstance.addBtnDef('sfccLinkBuilderAdd', {
            fn: function (currentAction) {
                // Plugin button logic
                editorInstance.saveRange();

                handleLinkBuilderOpen(editorInstance);
            },
            hasIcon: false,
            tag: 'a',
            title: 'Create or Edit Link'
        });

        return 'sfccLinkBuilderAdd';
    }

    function _linkBuilderBtnRemove(editorInstance) {
        editorInstance.addBtnDef('sfccLinkBuilderRemove', {
            fn: function () {
                editorInstance.unlink();
            },
            hasIcon: false,
            tag: 'a',
            title: 'Remove Link'
        });

        return 'sfccLinkBuilderRemove';
    }

    function handleLinkBuilderOpen(editorInstance) {
        emit(
            {
                type: 'sfcc:breakout',
                payload: {
                    id: 'sfcc:linkBuilder',
                    // title: 'The title to be displayed in the modal'
                }
            },
            handleLinkBuilderClose.bind(this, editorInstance)
        );
    }

    function handleLinkBuilderClose(editorInstance, { type, value }) {
        // Now the "value" can be passed back to Page Designer
        if (type === 'sfcc:breakoutApply') {
            handleLinkBuilderApply(editorInstance, value);
        }
    }

    async function handleLinkBuilderApply(editorInstance, value) {
        let newAnchor = await _createAnchor(editorInstance, value);

        //Delete the range's contents before inserting a new anchor.
        editorInstance.range.deleteContents();
        editorInstance.range.insertNode(newAnchor);

        editorInstance.syncCode();

        _handleInputChange.call(rootEditorElement);
    }

    async function _createAnchor(editorInstance, payload) {
        //Ensure any anchor in the current pointer is removed before creating a new anchor.
        //This also sets the range to the start/end positions of the current anchor.
        editorInstance.unlink();

        let anchorEl = document.createElement('a');
        let anchorHref = payload.value;
        let anchorLabel = editorInstance.getRangeText();

        if (Array.isArray(payload.value)) {
            anchorHref = `$abs('${payload.value.join("', '")}')$`;
            anchorLabel = anchorLabel || payload.value[2];
        }
        
        var finalURL = null;
        if (window.config && window.config.linkBuilderUrl && payload && Array.isArray(payload.value)) {
            var response = await fetch(window.config.linkBuilderUrl + '&linkData=' + payload.value.join(','),{
                method: 'GET',
        		crossDomain: true
            });
            finalURL = await response.json();
        }

        anchorEl.href = finalURL && finalURL.query || anchorHref;
        anchorEl.textContent = anchorLabel || anchorHref;

        return anchorEl;
    }

    function _inputTemplate(value) {
        return `
            <textarea class="" data-pd-component="html-editor">${value || ''}</textarea>
        `;
    }

    function _createNewInput(value) {
        document.body.insertAdjacentHTML('beforeend', _inputTemplate(value));

        rootEditorElement = document.querySelector(`[data-pd-component="html-editor"]`);

        if (rootEditorElement) {
            $.extend(true, $.trumbowyg, {
                //Add some optional translations
                langs: {
                    en: {
                        sfccLinkBuilder: 'Link Builder'
                    }
                },
                plugins: {
                    sfccLinkBuilder: {
                        //Code called by Trumbowyg core to register the plugin
                        init: function (trumbowyg) {
                            //Fill current Trumbowyg instance with the plugin default options
                            trumbowyg.o.plugins.sfccLinkBuilder = $.extend(true, {},
                                defaultOptions,
                                trumbowyg.o.plugins.sfccLinkBuilder || {}
                            );

                            trumbowyg.addBtnDef('sfccLinkBuilder', {
                                dropdown: buildLinkDropdown(trumbowyg),
                                tag: 'a',
                                ico: 'link'
                            });
                        }
                    }
                }
            });

            $(rootEditorElement).trumbowyg({
                btns: [
                    [ 'viewHTML' ],
                    [ 'undo', 'redo'], // Only supported in Blink browse rs
                    [ 'formatting' ],
                    [ 'strong', 'em', 'underline', 'del' ],
                    [ 'superscript', 'subscript' ],
                    // [ 'insertImage' ],
                    [ 'justifyLeft', 'justifyCenter', 'justifyRight', 'justifyFull' ],
                    [ 'unorderedList', 'orderedList' ],
                    [ 'horizontalRule' ],
                    [ 'removeformat' ],
                    // [ 'link' ],
                    [ 'sfccLinkBuilder' ],
                    [ 'fullscreen ']
                ],
                semantic: {
                    'b': 'strong',
                    'i': 'em',
                    'strike': 'del',
                    'div': 'div'
                }
            });

            $(rootEditorElement).trumbowyg().on('tbwchange', _handleInputChange);
        }
    }

    function _toggleDisabledInput(disable) {
        $(rootEditorElement).trumbowyg(disable ? 'disable' : 'enable');
    }

    function _getInputValue(inputEl) {
        return {value: $(inputEl).trumbowyg('html')};
    }

    /**
     * Change listener will inform page designer about currently selected value
     */
    function _handleInputChange() {
        const inputValue = _getInputValue(this);

        emit({
            type: 'sfcc:interacted'
        });

        emit({
            type: 'sfcc:value',
            payload: inputValue
        });
    }

    /**
    * initializes the base markup before page is ready. This is not part of the API, and called explicitely at the end of this module.
    */
    function init(data) {
        if (data && data.value && data.value.length) {
            _createNewInput(data.value);
        } else {
            _createNewInput();
        }
    };

    /** the page designer signals readiness to show this editor and provides an optionally pre selected value */
    listen('sfcc:ready', async ({ value, config, isDisabled, isRequired, dataLocale, displayLocale }) => {
        window.config = config;
        init(value);
    });

    // listen('sfcc:breakout', function(a, b) {
    //     console.log(a, b);
    // });

    // When a value was selected
    listen('sfcc:value', value => {});

    // When the editor must require the user to select something
    listen('sfcc:required', value => {});

    // When the editor is asked to disable its controls
    listen('sfcc:disabled', value => {
        if (rootEditorElement) {
            _toggleDisabledInput(value);
        }
    });
})();
