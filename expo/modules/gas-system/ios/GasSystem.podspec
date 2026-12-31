Pod::Spec.new do |s|
  s.name           = 'GasSystem'
  s.version        = '0.1.0'
  s.summary        = 'Gas local system module'
  s.description    = 'Things no maintained package does on Expo SDK 58. Build A: the launch readout (process start time and memory footprint), the privacy cover, and what stays out of phone backups. Build B extends it (craft program section 4).'
  s.license        = { :type => 'Proprietary' }
  s.author         = 'Gas'
  s.homepage       = 'https://example.invalid/gas-system'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { :git => 'https://example.invalid/gas-system.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
