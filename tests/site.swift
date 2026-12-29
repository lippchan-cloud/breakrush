import AppKit
import WebKit

// 通过 macOS 自带 WebKit 检查指定站点
@MainActor final class SiteCheck: NSObject, WKNavigationDelegate {
 let view = WKWebView(frame: NSRect(x:0, y:0, width:1280, height:720))
 func run() {
  view.navigationDelegate = self
  view.load(URLRequest(url: URL(string: CommandLine.arguments.dropFirst().first ?? "http://127.0.0.1:4179/")!))
  DispatchQueue.main.asyncAfter(deadline:.now()+45) { print("timeout");exit(1) }
 }
 func webView(_ webView:WKWebView, didFailProvisionalNavigation navigation:WKNavigation!, withError error: Error) {
  print(error.localizedDescription);exit(1)
 }
 func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
  let script = """
  const click=a=>document.querySelector('[data-action="'+a+'"]').click()
  if(document.querySelectorAll('.tile').length!==32)throw Error('missing roster')
  await Promise.all(Array.from(document.images).map(i=>i.decode()))
  click('prev')
  click('start')
  click('moves')
  click('try2')
  await new Promise(r=>setTimeout(r,1600))
  const canvas=document.querySelector('#screen')
  if(!canvas || canvas.closest('section').hidden) throw Error('no match')
  const text=document.querySelector('#mode').textContent
  return document.title+' / '+text+' / '+document.querySelectorAll('.tile').length+' fighters / '+canvas.width+' x '+canvas.height
  """
  webView.callAsyncJavaScript(script,arguments:[:],in:nil,in:.page) { result in
   switch result {
   case .success(let msg): print(msg);exit(0)
   case .failure(let error):print(error);exit(1)
   }
  }
 }
}
MainActor.assumeIsolated {
let app=NSApplication.shared
let tester=SiteCheck()
tester.run()
withExtendedLifetime(tester) { app.run() }
}
