#!/bin/sh
# Compile et lance l'essai de la file sur le Mac (quelques secondes, pas une compilation de l'app)
D=$(cd "$(dirname "$0")" && pwd); T=$(mktemp -d); swiftc -o "$T/essai" "$D/../ios/GestesFile.swift" "$D/main.swift" && "$T/essai"
