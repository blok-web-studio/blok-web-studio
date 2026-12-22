# build.sh name... : build models, a few at a time
cd "$(dirname "$0")/.."
export RAW="${RAW:-/tmp/blok-models}" THREADS=4; mkdir -p "$RAW"
B="${BLENDER:-blender}"
printf '%s\n' "$@" | xargs -P 3 -I{} sh -c "nice -n 10 $B -b --factory-startup --python-exit-code 1 -P models/{}.py > \$RAW/{}.log 2>&1; grep -E 'BUILT|Error|error:|line [0-9]+' \$RAW/{}.log | grep -v 'site-packages' | tail -5"
