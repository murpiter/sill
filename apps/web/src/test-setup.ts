// jsdom has no canvas; components fall back to still images.
HTMLCanvasElement.prototype.getContext = () => null;
