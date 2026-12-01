package com.macro.mall.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.macro.mall.common.api.CommonResult;
import com.macro.mall.service.P0AdminAccess;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.attribute.PosixFilePermissions;
import java.security.Principal;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

/** Edits only the three customer-facing page labels in the shared mini-program copy file. */
@RestController
@RequestMapping("/p0/mini-page-text")
public class MiniPageTextController {
    private static final Map<String, String> DEFAULTS = Map.of(
            "pickHeading", "自选区旅游活动",
            "pickItemSub", "查看活动规则与旅游正品",
            "consumeRouteTitle", "旅游路线",
            "consumeRouteDescription", "选一个主题，开启你的旅程");
    private static final Set<String> KEYS = DEFAULTS.keySet();

    private final P0AdminAccess access;
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;

    @Value("${mall.column-image-dir:/opt/mall-demo/column-images}")
    private String directory;

    public MiniPageTextController(P0AdminAccess access, JdbcTemplate jdbc, ObjectMapper mapper) {
        this.access = access;
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    @GetMapping
    public CommonResult<Map<String, String>> get(Principal principal) throws IOException {
        access.requireAuthorized(principal);
        Map<String, Object> saved = read();
        Map<String, String> result = new LinkedHashMap<>(DEFAULTS);
        for (String key : KEYS) {
            if (saved.get(key) instanceof String value && valid(value)) result.put(key, value);
        }
        return CommonResult.success(result);
    }

    @PutMapping
    public synchronized CommonResult<Boolean> save(Principal principal, @RequestBody Map<String, String> copy) throws IOException {
        long operator = access.requirePlatformAdmin(principal);
        if (copy == null || copy.isEmpty() || !KEYS.containsAll(copy.keySet()) || copy.values().stream().anyMatch(value -> !valid(value))) {
            throw new IllegalArgumentException("请填写页面文字，每处限1至80字且首尾不能有空格");
        }
        Path dir = Path.of(directory).toAbsolutePath().normalize();
        Files.createDirectories(dir);
        Path target = dir.resolve("home-copy.json");
        Map<String, Object> merged = read();
        merged.putAll(copy);
        Path temporary = Files.createTempFile(dir, "home-copy-", ".json");
        try {
            mapper.writeValue(temporary.toFile(), merged);
            if (Files.getFileStore(temporary).supportsFileAttributeView("posix")) {
                Files.setPosixFilePermissions(temporary, PosixFilePermissions.fromString("rw-r--r--"));
            }
            Files.move(temporary, target, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
        } finally {
            Files.deleteIfExists(temporary);
        }
        jdbc.update("INSERT INTO sys_audit_log(operator_name,operator_id,module,action,detail) VALUES(?,?,'miniapp','PAGE_TEXT',?)",
                principal.getName(), operator, String.join(",", KEYS));
        return CommonResult.success(true);
    }

    private Map<String, Object> read() throws IOException {
        Path file = Path.of(directory).toAbsolutePath().normalize().resolve("home-copy.json");
        if (!Files.isRegularFile(file)) return new LinkedHashMap<>();
        Map<?, ?> raw = mapper.readValue(file.toFile(), Map.class);
        Map<String, Object> result = new LinkedHashMap<>();
        for (Map.Entry<?, ?> entry : raw.entrySet()) {
            if (entry.getKey() instanceof String key) result.put(key, entry.getValue());
        }
        return result;
    }

    private static boolean valid(String value) {
        return value != null && !value.isBlank() && value.equals(value.trim())
                && value.codePointCount(0, value.length()) <= 80
                && value.chars().noneMatch(ch -> ch < 32 || ch == 127);
    }
}
