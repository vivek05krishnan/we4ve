import AppKit
import Foundation
let input = CommandLine.arguments[1]
let output = CommandLine.arguments[2]
guard let image = NSImage(contentsOfFile: input) else { fatalError("Cannot open image") }
var rect = CGRect(origin: .zero, size: image.size)
guard let cg = image.cgImage(forProposedRect: &rect, context: nil, hints: nil),
      let rep = NSBitmapImageRep(cgImage: cg) as NSBitmapImageRep? else { fatalError("Cannot decode image") }
let w = rep.pixelsWide, h = rep.pixelsHigh
var pixels = [SIMD4<UInt8>](repeating: .zero, count: w*h)
for y in 0..<h { for x in 0..<w { let c = rep.colorAt(x: x, y: y)!.usingColorSpace(.deviceRGB)!; pixels[y*w+x] = SIMD4(UInt8(c.redComponent*255), UInt8(c.greenComponent*255), UInt8(c.blueComponent*255), 255) } }
var sum = SIMD3<Double>(repeating: 0)
for y in [2,4,7,10,h-3,h-7,h-11] { for x in [2,4,7,10,w-3,w-7,w-11] { let p=pixels[y*w+x]; sum += SIMD3(Double(p.x),Double(p.y),Double(p.z)) } }
let target = sum / 49.0
func distance(_ p: SIMD4<UInt8>) -> Double { let d=SIMD3(Double(p.x),Double(p.y),Double(p.z))-target; return sqrt(d.x*d.x+d.y*d.y+d.z*d.z) }
for i in 0..<pixels.count { let p=pixels[i]; let lum=0.2126*Double(p.x)+0.7152*Double(p.y)+0.0722*Double(p.z); let alpha=UInt8(max(0,min(255,((165-lum)/95*255).rounded()))); pixels[i].w=alpha }
let out=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:w,pixelsHigh:h,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bitmapFormat:[],bytesPerRow:w*4,bitsPerPixel:32)!
for y in 0..<h { for x in 0..<w { let p=pixels[y*w+x]; out.setColor(NSColor(deviceRed:CGFloat(p.x)/255,green:CGFloat(p.y)/255,blue:CGFloat(p.z)/255,alpha:CGFloat(p.w)/255),atX:x,y:y) } }
try out.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:output))
