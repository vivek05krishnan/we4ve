import AppKit
import Foundation
let input=CommandLine.arguments[1], output=CommandLine.arguments[2]
guard let image=NSImage(contentsOfFile:input) else {fatalError("input")}
var rect=CGRect(origin:.zero,size:image.size)
guard let cg=image.cgImage(forProposedRect:&rect,context:nil,hints:nil) else {fatalError("decode")}
let rep=NSBitmapImageRep(cgImage:cg), w=rep.pixelsWide, h=rep.pixelsHigh
var pixels=[SIMD4<UInt8>](repeating:.zero,count:w*h), mask=[Bool](repeating:false,count:w*h)
for y in 0..<h { for x in 0..<w { let c=rep.colorAt(x:x,y:y)!.usingColorSpace(.deviceRGB)!; let p=SIMD4(UInt8(c.redComponent*255),UInt8(c.greenComponent*255),UInt8(c.blueComponent*255),255);pixels[y*w+x]=p;let rr=Double(p.x),g=Double(p.y),b=Double(p.z);let cream=rr>150 && g>132 && b>100;let orange=rr>72 && rr>g*1.3 && g>b*1.15 && y>175;let ear=rr>130 && rr-g>35 && x>140 && y<190;if (cream && !(x<145 && y<190)) || orange || ear { mask[y*w+x]=true } } }
let original=mask
for y in 0..<h { for x in 0..<w { if !original[y*w+x] { continue }; for dy in -7...7 { for dx in -7...7 { if dx*dx+dy*dy<=49 { let xx=x+dx,yy=y+dy;if xx>=0 && xx<w && yy>=0 && yy<h {mask[yy*w+xx]=true} } } } } }
let x0=60,y0=64,x1=470,y1=392,ow=x1-x0,oh=y1-y0
let out=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:ow,pixelsHigh:oh,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bitmapFormat:[],bytesPerRow:ow*4,bitsPerPixel:32)!
for y in 0..<oh { for x in 0..<ow { let p=pixels[(y+y0)*w+(x+x0)];let a=mask[(y+y0)*w+(x+x0)] ? CGFloat(1):CGFloat(0);out.setColor(NSColor(deviceRed:CGFloat(p.x)/255,green:CGFloat(p.y)/255,blue:CGFloat(p.z)/255,alpha:a),atX:x,y:y) } }
try out.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:output))
