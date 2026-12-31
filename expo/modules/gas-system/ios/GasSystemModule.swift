import Darwin
import ExpoModulesCore
import UIKit

// The local Expo module of Gas (craft program section 4). Build A holds the launch readout (spike S12,
// ops/spikes/c0b/S12.md): two numbers JavaScript cannot see, never stored or sent by this file; unit C3.1 shows them
// on About this build for testers (D-60 FR3). It also holds the privacy cover (S-891, PrivacyCover.swift) and what
// stays out of the phone's own backups (S-962, PhoneBackup.swift). Unit C11.0 extends this module for Build B.
public final class GasSystemModule: Module {
  // Used on the main thread only.
  private var cover: PrivacyCover?

  public func definition() -> ModuleDefinition {
    Name("GasSystem")

    OnCreate {
      PhoneBackup.leaveOutWebSession()
      DispatchQueue.main.async {
        let cover = PrivacyCover()
        cover.start()
        self.cover = cover
      }
    }

    OnDestroy {
      DispatchQueue.main.async { [cover] in cover?.stop() }
    }

    OnAppEntersBackground {
      PhoneBackup.leaveOutWebSession()
    }

    // Whether the cover goes up when Gas leaves the front, and its colour. Never called, there is no cover.
    Function("setPrivacyCover") { (wanted: Bool, color: UIColor) in
      DispatchQueue.main.async { self.cover?.want(wanted, color) }
    }

    // JavaScript has drawn what belongs in front (its lock cover, or the page): the cover may go.
    Function("privacyCoverDone") {
      DispatchQueue.main.async { self.cover?.pageReady() }
    }

    // Keeps the file of one stored value out of the phone's backups; false when it is not there or iOS refused. Asked after
    // each write, which makes a new file.
    Function("keepOutOfPhoneBackup") { (key: String) -> Bool in
      return PhoneBackup.leaveOut(key: key)
    }

    // Wall-clock time the kernel recorded for this process, in milliseconds since 1970. -1 when it cannot be read.
    Function("processStartMs") { () -> Double in
      return gasProcessStartMs()
    }

    // The process's physical footprint in bytes (what iOS counts against the app's memory limit). -1 on failure.
    Function("memoryFootprintBytes") { () -> Double in
      return gasMemoryFootprintBytes()
    }
  }
}

private func gasProcessStartMs() -> Double {
  var mib: [Int32] = [CTL_KERN, KERN_PROC, KERN_PROC_PID, getpid()]
  var info = kinfo_proc()
  var size = MemoryLayout<kinfo_proc>.stride
  let result = sysctl(&mib, UInt32(mib.count), &info, &size, nil, 0)
  if result != 0 || size == 0 {
    return -1
  }
  let start = info.kp_proc.p_starttime
  return Double(start.tv_sec) * 1000.0 + Double(start.tv_usec) / 1000.0
}

private func gasMemoryFootprintBytes() -> Double {
  var info = task_vm_info_data_t()
  var count = mach_msg_type_number_t(MemoryLayout<task_vm_info_data_t>.size / MemoryLayout<integer_t>.size)
  let result = withUnsafeMutablePointer(to: &info) { pointer in
    pointer.withMemoryRebound(to: integer_t.self, capacity: Int(count)) { rebound in
      task_info(mach_task_self_, task_flavor_t(TASK_VM_INFO), rebound, &count)
    }
  }
  if result != KERN_SUCCESS {
    return -1
  }
  return Double(info.phys_footprint)
}
