import AppKit
import Foundation
let input=CommandLine.arguments[1], output=CommandLine.arguments[2]
guard let image=NSImage(contentsOfFile:input) else {fatalError("input")}
var rect=CGRect(origin:.zero,size:image.size)
guard let cg=image.cgImage(forProposedRect:&rect,context:nil,hints:nil) else {fatalError("decode")}
let rep=NSBitmapImageRep(cgImage:cg), w=rep.pixelsWide, h=rep.pixelsHigh
var pixels=[SIMD4<UInt8>](repeating:.zero,count:w*h)
for y in 0..<h { for x in 0..<w { let c=rep.colorAt(x:x,y:y)!.usingColorSpace(.deviceRGB)!; pixels[y*w+x]=SIMD4(UInt8(c.redComponent*255),UInt8(c.greenComponent*255),UInt8(c.blueComponent*255),255) } }
func candidate(_ p:SIMD4<UInt8>)->Bool { let r=Double(p.x),g=Double(p.y),b=Double(p.z); return r>85 && r>g*1.22 && g>b*1.18 }
var seen=[Bool](repeating:false,count:w*h), queue=[Int](); queue.reserveCapacity(w*h/2)
for x in 0..<w { queue.append(x); queue.append((h-1)*w+x) }; for y in 0..<h { queue.append(y*w); queue.append(y*w+w-1) }
var head=0
while head<queue.count { let i=queue[head];head+=1;if seen[i]{continue};seen[i]=true;if !candidate(pixels[i]){continue};pixels[i].w=0;let x=i%w,y=i/w;if x>0{queue.append(i-1)};if x+1<w{queue.append(i+1)};if y>0{queue.append(i-w)};if y+1<h{queue.append(i+w)} }
let out=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:w,pixelsHigh:h,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bitmapFormat:[],bytesPerRow:w*4,bitsPerPixel:32)!
for y in 0..<h { for x in 0..<w { let p=pixels[y*w+x];out.setColor(NSColor(deviceRed:CGFloat(p.x)/255,green:CGFloat(p.y)/255,blue:CGFloat(p.z)/255,alpha:CGFloat(p.w)/255),atX:x,y:y) } }
try out.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:output))
