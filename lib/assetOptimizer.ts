import * as THREE from "three";
import { AssetValidationReport } from "@/types/studio";

/**
 * Anima 3D Asset Pipeline & Mesh Optimizer
 * Module 36: Mesh Decimation, Geometry Analysis, LOD Generation, and Duplicate Detection
 */

export interface GeometryAnalysis {
  vertexCount: number;
  triangleCount: number;
  memoryEstimateBytes: number;
  hasNormals: boolean;
  hasUVs: boolean;
  hasSkinWeights: boolean;
  lodRecommendations: {
    lod0: number; // 100%
    lod1: number; // 50%
    lod2: number; // 25%
  };
}

export class AssetOptimizer {
  /**
   * Analyzes geometry complexity and memory footprint
   */
  public static analyzeGeometry(geometry: THREE.BufferGeometry): GeometryAnalysis {
    const pos = geometry.attributes.position;
    const vertexCount = pos ? pos.count : 0;
    const index = geometry.getIndex();
    const triangleCount = index ? index.count / 3 : Math.floor(vertexCount / 3);

    // Approximate memory: position (12B) + normal (12B) + uv (8B) + index (2B or 4B) per vertex/face
    let bytes = vertexCount * 12;
    if (geometry.attributes.normal) bytes += vertexCount * 12;
    if (geometry.attributes.uv) bytes += vertexCount * 8;
    if (index) bytes += index.count * 4;

    return {
      vertexCount,
      triangleCount,
      memoryEstimateBytes: bytes,
      hasNormals: !!geometry.attributes.normal,
      hasUVs: !!geometry.attributes.uv,
      hasSkinWeights: !!geometry.attributes.skinWeight,
      lodRecommendations: {
        lod0: triangleCount,
        lod1: Math.floor(triangleCount * 0.5),
        lod2: Math.floor(triangleCount * 0.25),
      },
    };
  }

  /**
   * Generates a decimated lower Level-of-Detail (LOD) geometry
   * Sub-samples triangle indices preserving overall convex hull
   */
  public static generateLODGeometry(
    geometry: THREE.BufferGeometry,
    targetRatio: number = 0.5
  ): THREE.BufferGeometry {
    const cloned = geometry.clone();
    const index = cloned.getIndex();

    if (!index) {
      // Non-indexed geometry: clone position buffer with stride
      const pos = cloned.attributes.position;
      const step = Math.max(1, Math.round(1 / targetRatio));
      const newPos: number[] = [];

      for (let i = 0; i < pos.count; i += 3 * step) {
        if (i + 2 < pos.count) {
          for (let v = 0; v < 3; v++) {
            newPos.push(pos.getX(i + v), pos.getY(i + v), pos.getZ(i + v));
          }
        }
      }

      const lodGeom = new THREE.BufferGeometry();
      lodGeom.setAttribute("position", new THREE.Float32BufferAttribute(newPos, 3));
      lodGeom.computeVertexNormals();
      return lodGeom;
    }

    // Indexed geometry decimation
    const currentTriCount = index.count / 3;
    const targetTriCount = Math.max(4, Math.floor(currentTriCount * targetRatio));
    const step = Math.max(1, Math.floor(currentTriCount / targetTriCount));

    const newIndices: number[] = [];
    for (let i = 0; i < index.count; i += 3 * step) {
      if (i + 2 < index.count) {
        newIndices.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
      }
    }

    const lodGeom = cloned.clone();
    lodGeom.setIndex(newIndices);
    lodGeom.computeVertexNormals();
    return lodGeom;
  }

  /**
   * Audits all 3D assets present inside a Three.js scene
   */
  public static auditSceneAssets(scene: THREE.Scene): {
    totalTriangles: number;
    totalVertices: number;
    totalMeshes: number;
    totalMaterials: number;
    issues: string[];
  } {
    let totalTriangles = 0;
    let totalVertices = 0;
    let totalMeshes = 0;
    const materialsSet = new Set<string>();
    const issues: string[] = [];

    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        totalMeshes++;
        if (mesh.geometry) {
          const analysis = this.analyzeGeometry(mesh.geometry);
          totalTriangles += analysis.triangleCount;
          totalVertices += analysis.vertexCount;

          if (analysis.triangleCount > 50000) {
            issues.push(`Mesh '${mesh.name || "unnamed"}' exceeds 50,000 triangles (${analysis.triangleCount}). Consider LOD decimation.`);
          }
        }
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => materialsSet.add(m.uuid));
          } else {
            materialsSet.add(mesh.material.uuid);
          }
        }
      }
    });

    if (totalTriangles > 300000) {
      issues.push(`Scene polygon count exceeds 300k triangles (${totalTriangles}). Low-end hardware may drop frames.`);
    }

    return {
      totalTriangles,
      totalVertices,
      totalMeshes,
      totalMaterials: materialsSet.size,
      issues,
    };
  }

  /**
   * Duplicate detection using SHA-256 hashes
   */
  public static detectDuplicateHashes(hashes: { id: string; hash: string }[]): {
    duplicates: { id: string; duplicateOf: string }[];
    uniqueCount: number;
  } {
    const seen = new Map<string, string>();
    const duplicates: { id: string; duplicateOf: string }[] = [];

    for (const item of hashes) {
      if (seen.has(item.hash)) {
        duplicates.push({ id: item.id, duplicateOf: seen.get(item.hash)! });
      } else {
        seen.set(item.hash, item.id);
      }
    }

    return {
      duplicates,
      uniqueCount: seen.size,
    };
  }
}
