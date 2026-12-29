'use strict';

/**
 * Copyright 2014-2027 the HtmlGoBoard project authors.
 * All rights reserved.
 * Project  WebSDK
 * Author   Ilya Kirillov
 * Date     14.03.15
 * Time     13:05
 */

const editor = chrome.runtime.getURL('content/editor.html');
const fileSuffix = '\\.(sgf|gib|ngf)([?&#].*)?$';
const sgfTypes = ['application/x-go-sgf', 'application/x-sgf'];
const downloadTypes = ['application/octet-stream', 'text/plain'];

chrome.action.onClicked.addListener(() => {
    chrome.tabs.create({url: editor});
});

function contentTypes(types) {
    return [{
        header: 'content-type',
        values: types.flatMap(type => [type, type + ';*'])
    }];
}

// Dynamic rules survive worker shutdown and use the ID of this installation.
// Keep the original URL intact, including escaped characters and query parameters.
chrome.runtime.onInstalled.addListener(async () => {
    const conditions = [
        {regexFilter: '^file://.+' + fileSuffix},
        {
            regexFilter: '^https?://.+$',
            requestMethods: ['get'],
            responseHeaders: contentTypes(sgfTypes)
        },
        {
            regexFilter: '^https?://.+' + fileSuffix,
            requestMethods: ['get'],
            responseHeaders: contentTypes(downloadTypes)
        }
    ];
    const rules = conditions.map((condition, index) => ({
        id: index + 1,
        action: {
            type: 'redirect',
            redirect: {regexSubstitution: editor + '#file=\\0'}
        },
        condition: {...condition, resourceTypes: ['main_frame'], isUrlFilterCaseSensitive: false}
    }));

    await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: rules.map(rule => rule.id),
        addRules: rules
    });
});

// Let embedded downloads proceed in the frame and open the board in a new tab.
const gameFile = new RegExp(fileSuffix, 'i');
chrome.webRequest.onHeadersReceived.addListener(details => {
    if (details.method !== 'GET' || details.statusCode !== 200)
        return;

    const header = details.responseHeaders.find(h => h.name.toLowerCase() === 'content-type');
    const type = header?.value?.split(';', 1)[0].trim().toLowerCase();
    if (sgfTypes.includes(type) || (downloadTypes.includes(type) && gameFile.test(details.url)))
        chrome.tabs.create({url: editor + '#file=' + details.url});
}, {urls: ['http://*/*', 'https://*/*'], types: ['sub_frame']}, ['responseHeaders']);
