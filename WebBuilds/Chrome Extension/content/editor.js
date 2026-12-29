'use strict';

/**
 * Copyright 2014-2027 the HtmlGoBoard project authors.
 * All rights reserved.
 * Project  WebSDK
 * Author   Ilya Kirillov
 * Date     14.03.15
 * Time     13:05
 */

var sFilePath  = null;
var oGameTree  = null;
var bFreshLoad = true;

window.onload         = OnDocumentReady;
window.onbeforeunload = OnDocumentClose;
window.onresize       = OnDocumentResize;

function BodyFocus()
{
    if (oGameTree)
        GoBoardApi.Focus(oGameTree);
}

function LoadFromCache()
{
    var oFilesInfo = GetCachesFiles();
    GoBoardApi.Load_Sgf(oGameTree, oFilesInfo[sFilePath].File, null, oFilesInfo[sFilePath].MoveRef);

    if (oFilesInfo[sFilePath].StartNodeRef)
        GoBoardApi.Set_StartNodeByReference(oGameTree, oFilesInfo[sFilePath].StartNodeRef);

    document.title = GoBoardApi.Get_MatchName(oGameTree);

    document.getElementById("divCachedFile").style.display = "none";
    document.getElementById("idBlurDiv").style.display     = "none";

    bFreshLoad = false;
    BodyFocus();
}

function ShowLoadError()
{
    document.getElementById("loadError").hidden = false;
}

async function FreshLoad(readFile, sExt)
{
    document.getElementById("divCachedFile").style.display = "none";
    document.getElementById("idBlurDiv").style.display = "block";
    document.getElementById("divId").inert = true;
    try
    {
        const text = await readFile();
        if (!text || (sExt === "sgf" && !/^\s*\(\s*;/.test(text)))
            throw new Error("Invalid game file");

        GoBoardApi.Load_Sgf(oGameTree, text, null, null, sExt);
        document.title = GoBoardApi.Get_MatchName(oGameTree);
    }
    catch
    {
        ShowLoadError();
    }
    finally
    {
        document.getElementById("idBlurDiv").style.display = "none";
        document.getElementById("divId").inert = false;
        BodyFocus();
    }
}

function OpenGame(key, sExt, readFile)
{
    sFilePath = key;
    if (GetCachesFiles()?.[key])
    {
        document.getElementById("idButtonFreshLoad").onclick = () => FreshLoad(readFile, sExt);
        document.getElementById("divCachedFile").style.display = "block";
        document.getElementById("idBlurDiv").style.display = "block";
    }
    else
        FreshLoad(readFile, sExt);
}

function OpenGameURL(source)
{
    if (!URL.canParse(source))
        return ShowLoadError();

    const url = new URL(source);
    const remote = url.protocol === "https:" || url.protocol === "http:";
    // A download can name the file in the query, or identify SGF only by Content-Type.
    const name = remote ? url.pathname + url.search : url.pathname;
    const extension = /\.(sgf|ngf|gib)(?:[?&]|$)/i.exec(name)?.[1].toLowerCase();
    if (url.username || url.password || (!remote && (url.protocol !== "file:" || !extension)))
        return ShowLoadError();

    OpenGame(url.href, extension || "sgf", async () => {
        const response = await fetch(url, {signal: AbortSignal.timeout(30000)});
        if (!response.ok)
            throw new Error("Could not read the game");
        return response.text();
    });
}

async function OpenChromeOSFile({files})
{
    // With multiple-clients ChromeOS launches one editor per selected file.
    if (!files?.length)
        return;

    try
    {
        const file = await files[0].getFile();
        const key = "chromeos:" + file.name + ":" + file.size + ":" + file.lastModified;
        OpenGame(key, file.name.split(".").pop().toLowerCase(), () => file.text());
    }
    catch
    {
        ShowLoadError();
    }
}

function OnDocumentReady()
{
    document.getElementById("divId").onfocus             = BodyFocus;
    document.getElementById("idButtonCacheLoad").onclick = LoadFromCache;
    document.getElementById("dismissError").onclick = () => {
        document.getElementById("loadError").hidden = true;
        BodyFocus();
    };

    oGameTree = GoBoardApi.Create_GameTree();
    GoBoardApi.Set_Sound(oGameTree, "Sound");
    // The SDK also registers sounds for online play. Load only clips used by the board.
    for (const sound of document.querySelectorAll("audio"))
        sound.preload = "none";
    GoBoardApi.Create_BoardCommentsButtonsNavigator(oGameTree, "divId");

    // Redirects use a raw fragment. Keep supporting previously bookmarked ?file= links.
    const source = location.hash.startsWith("#file=") ? location.hash.slice(6)
        : new URLSearchParams(location.search).get("file");
    if (source)
        return OpenGameURL(source);

    if (window.launchQueue)
        window.launchQueue.setConsumer(OpenChromeOSFile);

    const cached = GetCachesFiles()?.default;
    if (cached)
        GoBoardApi.Load_Sgf(oGameTree, cached.File, null, cached.MoveRef);
}

function OnDocumentClose()
{
    if (!oGameTree || (bFreshLoad && !GoBoardApi.Is_Modified(oGameTree)))
        return;

    var oFilesInfo = GetCachesFiles();
    if (!oFilesInfo)
        oFilesInfo = {};

    var sSgf          = GoBoardApi.Save_Sgf(oGameTree);
    var sMoveRef      = GoBoardApi.Get_MoveReference(oGameTree, false);
    var sStartNodeRef = GoBoardApi.Get_MoveReference(oGameTree, false, 1);
    if (sFilePath && "" !== sFilePath)
    {
        var nCurIndex = -1;
        if (oFilesInfo[sFilePath])
            nCurIndex = oFilesInfo[sFilePath].Index;

        for (var sCurPath in oFilesInfo)
        {
            if (sCurPath === "default")
                continue;

            if (oFilesInfo[sCurPath].Index < nCurIndex || -1 === nCurIndex)
                oFilesInfo[sCurPath].Index++;

            if (oFilesInfo[sCurPath].Index > 10)
                delete oFilesInfo[sCurPath];
        }

        oFilesInfo[sFilePath] =
        {
            Index        : 0,
            File         : sSgf,
            MoveRef      : sMoveRef,
            StartNodeRef : sStartNodeRef
        };
    }
    else
    {
        oFilesInfo["default"] =
        {
            File         : sSgf,
            MoveRef      : sMoveRef,
            StartNodeRef : sStartNodeRef
        };
    }

    SetCachedFiles(oFilesInfo);
}

function OnDocumentResize()
{
    if (oGameTree)
        GoBoardApi.Update_Size(oGameTree);
}

function GetCachesFiles()
{
    var sFilesInfo = localStorage.getItem("WebGoBoard_ChromeExtension_Cache");
    return JSON.parse(sFilesInfo);
}

function SetCachedFiles(oFilesInfo)
{
    localStorage.setItem("WebGoBoard_ChromeExtension_Cache", JSON.stringify(oFilesInfo));
}
