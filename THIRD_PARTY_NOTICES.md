# Third-party software and model notices

This site runs inference on the visitor's device. It does not use hosted inference APIs.

| Component | Version / upstream | License |
|---|---|---|
| MediaPipe Tasks Vision | Google, @mediapipe/tasks-vision 1.4.0 | Apache-2.0, LICENSE and bundled NOTICE retained |
| MagicTouch v2 interactive segmentation task | litert-community/MediaPipe-InteractiveSegmenter-MagicTouch, revision 61de3ef0dcf18e1ad21636bb206439dff5cf516d | Apache-2.0 as stated in its model repository; original model card is v1 and its benchmarks are not used for v2 |
| DINOv2 Small | Meta facebookresearch/dinov2 and facebook/dinov2-small | Apache-2.0, Meta copyright and license retained |
| DINOv2 ONNX conversion | Xenova/dinov2-small, revision c2bb04a51fab207c420665f1946016107bffc701 | Converted derivative of the upstream Apache-2.0 model. Conversion repository identifies the base model; original Apache-2.0 license retained. No separate conversion license file was supplied. |
| ONNX Runtime Web | Microsoft, 1.23.2 | MIT, LICENSE and ThirdPartyNotices retained |
| TensorFlow.js | TensorFlow authors, 4.22.0 | Apache-2.0. Two local CSP compatibility changes: dynamic global-object Function replaced by globalThis; regenerator dynamic Function assignment replaced by direct globalThis assignment. See licenses/tfjs-LOCAL_PATCH.txt. |
| MobileNet v1 1.0 224 model | TensorFlow / tfjs-models | Apache-2.0, upstream licenses retained |

Full license texts and notices are in `licenses/` and `vendor/`. Model download URLs, exact byte sizes and SHA-256 checksums are in `assets-lock.json` in the source repository. Model bytes are not modified by Object Gate; the browser resizes and normalizes input images as documented by the feature model.

Sources:

- https://github.com/google-ai-edge/mediapipe
- https://huggingface.co/litert-community/MediaPipe-InteractiveSegmenter-MagicTouch
- https://github.com/facebookresearch/dinov2
- https://huggingface.co/facebook/dinov2-small
- https://huggingface.co/Xenova/dinov2-small
- https://github.com/microsoft/onnxruntime
- https://github.com/tensorflow/tfjs
- https://github.com/tensorflow/tfjs-models

The model licenses do not grant rights to arbitrary products, photographs or trademarks. Only products authorized by the content owner should be registered. Original registration photographs are not included in the published website.
