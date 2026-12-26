import AppKit
import Foundation
let basePath=CommandLine.arguments[1], screenPath=CommandLine.arguments[2], outPath=CommandLine.arguments[3]
guard let base=NSImage(contentsOfFile:basePath), let screen=NSImage(contentsOfFile:screenPath) else {fatalError("load")}
let w=1536,h=1024
let out=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:w,pixelsHigh:h,bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bitmapFormat:[],bytesPerRow:w*4,bitsPerPixel:32)!
NSGraphicsContext.saveGraphicsState()
let context=NSGraphicsContext(bitmapImageRep:out)!
NSGraphicsContext.current=context
context.imageInterpolation = .high
base.draw(in:CGRect(x:0,y:0,width:w,height:h),from:.zero,operation:.copy,fraction:1)
let target=CGRect(x:468,y:h-480,width:462,height:360)
screen.draw(in:target,from:.zero,operation:.sourceOver,fraction:1)
context.flushGraphics()
NSGraphicsContext.restoreGraphicsState()
try out.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:outPath))
