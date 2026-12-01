package com.macro.mall.controller;
import com.macro.mall.common.api.CommonResult;
import com.macro.mall.service.P0AdminAccess;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import java.nio.file.*;
import java.security.Principal;
import java.util.*;
@RestController
@RequestMapping("/p0/banner-viewports")
public class BannerViewportController {
 private final P0AdminAccess access; private final ObjectMapper json;
 @Value("${mall.column-image-dir:/opt/mall-demo/column-images}") private String directory;
 public BannerViewportController(P0AdminAccess access,ObjectMapper json){this.access=access;this.json=json;}
 public record Viewport(String url,double x,double y,double zoom){}
 @PutMapping
 public synchronized CommonResult<Boolean> save(Principal principal,@RequestBody Viewport body) throws Exception {
  access.requirePlatformAdmin(principal);
  if(body.url()==null || !body.url().matches("/static/festive-home/(?:hero(?:-[a-z0-9-]+)?|pick|rebuy|consume)[.]jpg") || !Double.isFinite(body.x()) || !Double.isFinite(body.y()) || !Double.isFinite(body.zoom()) || body.x()<0 || body.x()>100 || body.y()<0 || body.y()>100 || body.zoom()<1 || body.zoom()>3) throw new IllegalArgumentException("图片展示范围无效");
  Path dir=Path.of(directory);Files.createDirectories(dir);
  Path target=dir.resolve("hero-viewports.json");
  Map<String,Object> data=Files.exists(target)?json.readValue(target.toFile(),LinkedHashMap.class):new LinkedHashMap<>();
  data.put(body.url(),Map.of("x",body.x(),"y",body.y(),"zoom",body.zoom()));
  Path temp=Files.createTempFile(dir,"hero-viewports-",".json");
  try { json.writeValue(temp.toFile(),data);Files.setPosixFilePermissions(temp,java.nio.file.attribute.PosixFilePermissions.fromString("rw-r--r--"));Files.move(temp,target,StandardCopyOption.ATOMIC_MOVE,StandardCopyOption.REPLACE_EXISTING);}
  finally{Files.deleteIfExists(temp);}
  return CommonResult.success(true);
 }
}
