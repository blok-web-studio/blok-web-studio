# build.sh name... : model, bake, compress. Three at a time.
# Needs BLENDER and GLTF (the gltf-transform command) when they are not on the PATH.
cd "$(dirname "$0")/.."
export RAW="${RAW:-/tmp/blok-models}" THREADS=4 B="${BLENDER:-blender}" G="${GLTF:-gltf-transform}"
mkdir -p "$RAW" public/models
printf '%s\n' "$@" | xargs -P 3 -I{} sh -c '
  nice -n 10 "$B" -b --factory-startup --python-exit-code 1 -P models/{}.py > "$RAW/{}.log" 2>&1 || { echo "FAILED {}"; grep -E "Error|line [0-9]+" "$RAW/{}.log" | tail -6; exit 0; }
  "$G" weld "$RAW/{}.glb" "$RAW/{}-w.glb" > /dev/null && "$G" simplify "$RAW/{}-w.glb" "$RAW/{}-s.glb" --ratio $(case {} in rows) echo 0.3;; care|faq) echo 0.3;; *) echo 0.35;; esac) --error $(case {} in rows|care|faq) echo 0.0014;; vessels) echo 0.0009;; platform|note|letters) echo 0.00012;; *) echo 0.0006;; esac) > /dev/null
  "$G" draco "$RAW/{}-s.glb" public/models/{}.glb --quantize-position $(case {} in rows|care|faq) echo 12;; *) echo 13;; esac) --quantize-normal $(case {} in rows|care|faq) echo 8;; *) echo 10;; esac) --quantize-color 8 --quantize-texcoord 11 > /dev/null
  magick "$RAW/{}-ao.png" -colorspace Gray -blur 0x1.1 -level 0,92% -quality $(case {} in rows|care|faq) echo 50;; *) echo 74;; esac) public/models/{}.webp
  grep BUILT "$RAW/{}.log"; ls -l public/models/{}.* | awk "{print \$5, \$9}"'
