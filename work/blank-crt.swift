import AppKit
import Foundation
let input=CommandLine.arguments[1],output=CommandLine.arguments[2]
guard let image=NSImage(contentsOfFile:input) else {fatalError("input")}
let w=1536,h=1024
let out=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:w,pixelsHigh:h,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bitmapFormat:[],bytesPerRow:w*4,bitsPerPixel:32)!
NSGraphicsContext.saveGraphicsState();let ctx=NSGraphicsContext(bitmapImageRep:out)!;NSGraphicsContext.current=ctx;ctx.imageInterpolation = .high
image.draw(in:CGRect(x:0,y:0,width:w,height:h),from:.zero,operation:.copy,fraction:1)
let rect=CGRect(x:468,y:544,width:462,height:360)
NSColor(calibratedRed:0.08,green:0.07,blue:0.06,alpha:1).setFill()
NSBezierPath(roundedRect:rect,xRadius:40,yRadius:40).fill()
ctx.flushGraphics();NSGraphicsContext.restoreGraphicsState()
try out.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:output))
