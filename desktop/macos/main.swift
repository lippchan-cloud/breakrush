import AppKit
import WebKit

@MainActor
final class Game: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKScriptMessageHandler {
    let testing = CommandLine.arguments.contains("--self-test")
    private var window: NSWindow!
    private var web: WKWebView!
    private let source = Bundle.main.url(forResource: "index", withExtension: "html")!

    func applicationDidFinishLaunching(_ notification: Notification) {
        let config = WKWebViewConfiguration()
        config.userContentController.add(self, name: "fullscreen")
        config.mediaTypesRequiringUserActionForPlayback = []
        let rect = NSRect(x: 0, y: 0, width: 1280, height: 720)
        web = WKWebView(frame: rect, configuration: config)
        web.navigationDelegate = self
        web.underPageBackgroundColor = .black
        web.allowsBackForwardNavigationGestures = false
        window = NSWindow(contentRect: rect, styleMask: [.titled, .closable, .miniaturizable, .resizable],
                          backing: .buffered, defer: false)
        window.title = "裂空对决 · BREAK RUSH"
        window.contentMinSize = NSSize(width: 800, height: 500)
        window.contentView = web
        window.isReleasedWhenClosed = false
        window.collectionBehavior = .fullScreenPrimary
        window.center()
        let menu = NSMenu()
        let app = NSMenu(title: "Break Rush")
        app.addItem(withTitle: "隐藏裂空对决", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        app.addItem(.separator())
        app.addItem(withTitle: "退出裂空对决", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let appItem = NSMenuItem()
        appItem.submenu = app
        menu.addItem(appItem)
        let view = NSMenu(title: "窗口")
        view.addItem(withTitle: "切换全屏", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
            .keyEquivalentModifierMask = [.control,.command]
        view.addItem(withTitle: "最小化", action: #selector(NSWindow.miniaturize(_:)), keyEquivalent: "m")
        view.addItem(withTitle: "关闭", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        let windowItem = NSMenuItem()
        windowItem.submenu = view
        menu.addItem(windowItem)
        NSApp.mainMenu = menu
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(web)
        if !testing { NSApp.activate(ignoringOtherApps: true) }
        web.loadFileURL(source, allowingReadAccessTo: source)
        if testing { DispatchQueue.main.asyncAfter(deadline: .now()+20) { exit(3) } }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ app: NSApplication) -> Bool { true }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        if message.frameInfo.isMainFrame && message.name == "fullscreen" && message.body as? String == "toggle" {
            window.toggleFullScreen(nil)
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.standardizedFileURL == source.standardizedFileURL ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard testing else { return }
        let script = """
        if(document.querySelectorAll('.tile').length!==32)throw Error('roster')
        await Promise.all(Array.from(document.images).map(i=>i.decode()))
        const click=k=>document.querySelector('[data-action='+k+']').click()
        click('prev');click('start');click('moves');click('try2')
        await new Promise(r=>setTimeout(r,1100))
        const c=document.getElementById('screen')
        if(c.closest('section').hidden || c.toDataURL().length<80000)throw Error('empty stage')
        return document.title+' / '+document.getElementById('mode').textContent+' / 32 portraits / '+c.width+' x '+c.height
        """
        webView.callAsyncJavaScript(script, arguments: [:], in: nil, in: .page) { result in
            switch result {
            case .success(let report): print(report); exit(0)
            case .failure(let error): print(error); exit(1)
            }
        }
    }
}

MainActor.assumeIsolated {
    let app = NSApplication.shared
    let game = Game()
    app.setActivationPolicy(game.testing ? .accessory : .regular)
    app.delegate = game
    withExtendedLifetime(game) { app.run() }
}
