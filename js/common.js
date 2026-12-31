;(function setTitle() {
    let parts = location.pathname.split('/');
    let folderName = parts[parts.length - 2];
    document.title = folderName;
})();
