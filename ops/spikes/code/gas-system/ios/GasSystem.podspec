Pod::Spec.new do |s|
  s.name           = 'GasSystem'
  s.version        = '0.0.1'
  s.summary        = 'Gas local system module (C0b spikes S8, S9, S12)'
  s.description    = 'Launch readout, Home Screen quick actions, on-device text recognition and a share-in view for the C0b spikes. Not shipped.'
  s.license        = { :type => 'Proprietary' }
  s.author         = 'Gas'
  s.homepage       = 'https://example.invalid/gas-system'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { :git => 'https://example.invalid/gas-system.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.{h,m,swift}'
  s.resource_bundles = { 'GasSystemSpike' => ['spike/*.png'] }
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
