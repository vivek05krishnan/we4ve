import AppKit
let i=NSImage(contentsOfFile:CommandLine.arguments[1])!;var r=CGRect(origin:.zero,size:i.size);let cg=i.cgImage(forProposedRect:&r,context:nil,hints:nil)!;let b=NSBitmapImageRep(cgImage:cg)
for (x,y) in [(260,160),(240,200),(470,90),(200,300),(40,50),(300,350),(90,350),(430,350),(300,100)] {let c=b.colorAt(x:x,y:y)!.usingColorSpace(.deviceRGB)!;print(x,y,Int(c.redComponent*255),Int(c.greenComponent*255),Int(c.blueComponent*255))}
