cell 1
import cv2
import numpy as np
import matplotlib.pyplot as plt
from pathlib import Path

Cell 2
from pathlib import Path
import cv2
import matplotlib.pyplot as plt

folder_path = Path(r"C:\Users\Hp\Desktop\Plant disease Dataset.zip"
    r"?"
)

extensions = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}

# Find all images, including images inside subfolders
image_files = sorted([
    p for p in folder_path.rglob("*")
    if p.is_file() and p.suffix.lower() in extensions
])

print("Total images found:", len(image_files))

# Select the first 5 images
first_5_images = image_files[:5]

if not first_5_images:
    raise FileNotFoundError("No images found in the dataset folder.")

# Display the images
plt.figure(figsize=(15, 10))

for i, path in enumerate(first_5_images):
    img = cv2.imread(str(path))

    if img is None:
        print("Could not load:", path.name)
        continue

    # Convert BGR to RGB
    img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

    print(f"Image {i + 1}: {path.name}")
    print("Dimensions:", img.shape)

    plt.subplot(2, 3, i + 1)
    plt.imshow(img_rgb)
    plt.title(path.name)
    plt.axis("off")

plt.tight_layout()
plt.show()

Cell 3
img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

plt.figure(figsize=(6, 5))
plt.imshow(img_rgb)
plt.title("Original Image")
plt.axis("off")
plt.show()

Cell 4
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

plt.figure(figsize=(6, 5))
plt.imshow(gray, cmap="gray")
plt.title("Grayscale Image")
plt.axis("off")
plt.show()

Cell 5
blur = cv2.GaussianBlur(img, (5, 5), 0)

blur_rgb = cv2.cvtColor(blur, cv2.COLOR_BGR2RGB)

plt.figure(figsize=(6, 5))
plt.imshow(blur_rgb)
plt.title("Gaussian Blur")
plt.axis("off")
plt.show()

Cell 6
edges = cv2.Canny(gray, 100, 200)

plt.figure(figsize=(6, 5))
plt.imshow(edges, cmap="gray")
plt.title("Canny Edge Detection")
plt.axis("off")
plt.show()

Cell 7
_, binary = cv2.threshold(
    gray,
    127,
    255,
    cv2.THRESH_BINARY
)

plt.figure(figsize=(6, 5))
plt.imshow(binary, cmap="gray")
plt.title("Binary Thresholding")
plt.axis("off")
plt.show()

Cell 8
kernel = np.array([
    [0, -1, 0],
    [-1, 5, -1],
    [0, -1, 0]
])

sharp = cv2.filter2D(img, -1, kernel)

sharp_rgb = cv2.cvtColor(sharp, cv2.COLOR_BGR2RGB)

plt.figure(figsize=(6, 5))
plt.imshow(sharp_rgb)
plt.title("Sharpened Image")
plt.axis("off")
plt.show()

Cell 9
results = [
    ("Original", img_rgb, None),
    ("Grayscale", gray, "gray"),
    ("Gaussian Blur", blur_rgb, None),
    ("Edge Detection", edges, "gray"),
    ("Threshold", binary, "gray"),
    ("Sharpened", sharp_rgb, None)
]

plt.figure(figsize=(14, 8))

for i, (title, image, cmap) in enumerate(results):
    plt.subplot(2, 3, i + 1)
    plt.imshow(image, cmap=cmap)
    plt.title(title)
    plt.axis("off")

plt.tight_layout()
plt.show()