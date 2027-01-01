Pod::Spec.new do |s|
  s.name           = 'GestesSeance'
  s.version        = '1.0.0'
  s.summary        = 'File des gestes faits depuis l\'écran verrouillé (carte de séance)'
  s.description    = 'Garde sur le téléphone chaque appui fait sur la carte de séance, avant que le JavaScript de l\'app soit prêt.'
  s.license        = 'MIT'
  s.author         = 'Muscu'
  s.homepage       = 'https://crakizi.github.io/muscu'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
