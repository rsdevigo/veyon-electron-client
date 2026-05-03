//! Android secret store: AES-GCM via Android Keystore + ciphertext in `SharedPreferences`
//! (hardware-backed keys when the OEM supports it).

use base64::{engine::general_purpose::STANDARD as B64, Engine as _};
use jni::objects::{JObject, JString, JValue};
use jni::JavaVM;
use tauri::AppHandle;

use super::{StorageError, VEYON_CREDENTIAL_PREFIX};

const MASTER_ALIAS: &str = "veyon_aes_master_v1";
const PREFS_NAME: &str = "io.veyon.client.mobile.secure_store";
const GCM_IV_LEN: usize = 12;
const GCM_TAG_BITS: i32 = 128;

fn map_jni<T>(r: Result<T, jni::errors::Error>) -> Result<T, StorageError> {
  r.map_err(|e| StorageError::Msg(e.to_string()))
}

fn with_android_ctx<R>(
  f: impl FnOnce(&mut jni::JNIEnv, JObject) -> Result<R, StorageError>,
) -> Result<R, StorageError> {
  let ctx = ndk_context::android_context();
  let vm = unsafe { JavaVM::from_raw(ctx.vm().cast()) }
    .map_err(|e| StorageError::Msg(format!("JavaVM::from_raw failed: {e:?}")))?;
  let mut env = vm
    .attach_current_thread()
    .map_err(|e| StorageError::Msg(e.to_string()))?;
  let ctx_obj = unsafe { JObject::from_raw(ctx.context().cast()) };
  f(&mut env, ctx_obj)
}

fn load_android_keystore(env: &mut jni::JNIEnv) -> Result<JObject, StorageError> {
  let ks_cls = map_jni(env.find_class("java/security/KeyStore"))?;
  let provider = map_jni(env.new_string("AndroidKeyStore"))?;
  let ks = map_jni(
    env
      .call_static_method(
        ks_cls,
        "getInstance",
        "(Ljava/lang/String;)Ljava/security/KeyStore;",
        &[JValue::Object(&provider)],
      )?
      .l(),
  )?;
  map_jni(env.call_method(
    &ks,
    "load",
    "(Ljava/security/KeyStore$LoadStoreParameter;)V",
    &[JValue::Object(JObject::null())],
  ))?;
  Ok(ks)
}

fn generate_aes_master_key(env: &mut jni::JNIEnv) -> Result<(), StorageError> {
  let kp = map_jni(env.find_class("android/security/keystore/KeyProperties"))?;
  let purpose_enc = map_jni(env.get_static_field(&kp, "PURPOSE_ENCRYPT", "I"))?.i()?;
  let purpose_dec = map_jni(env.get_static_field(&kp, "PURPOSE_DECRYPT", "I"))?.i()?;
  let purposes = purpose_enc | purpose_dec;

  let builder_cls = map_jni(env.find_class("android/security/keystore/KeyGenParameterSpec$Builder"))?;
  let alias = map_jni(env.new_string(MASTER_ALIAS))?;
  let mut builder = map_jni(env.new_object(
    builder_cls,
    "(Ljava/lang/String;I)V",
    &[JValue::Object(&alias), JValue::Int(purposes)],
  ))?;

  let gcm = map_jni(env.new_string("GCM"))?;
  let modes = map_jni(env.new_object_array(1, "java/lang/String", JObject::null()))?;
  map_jni(env.set_object_array_element(&modes, 0, &gcm))?;
  builder = map_jni(
    env
      .call_method(
        &builder,
        "setBlockModes",
        "([Ljava/lang/String;)Landroid/security/keystore/KeyGenParameterSpec$Builder;",
        &[JValue::Object(&modes)],
      )?
      .l(),
  )?;

  let pad = map_jni(env.new_string("NoPadding"))?;
  let pads = map_jni(env.new_object_array(1, "java/lang/String", JObject::null()))?;
  map_jni(env.set_object_array_element(&pads, 0, &pad))?;
  builder = map_jni(
    env
      .call_method(
        &builder,
        "setEncryptionPaddings",
        "([Ljava/lang/String;)Landroid/security/keystore/KeyGenParameterSpec$Builder;",
        &[JValue::Object(&pads)],
      )?
      .l(),
  )?;

  builder = map_jni(
    env
      .call_method(
        &builder,
        "setKeySize",
        "(I)Landroid/security/keystore/KeyGenParameterSpec$Builder;",
        &[JValue::Int(256)],
      )?
      .l(),
  )?;

  let spec = map_jni(
    env
      .call_method(
        builder,
        "build",
        "()Landroid/security/keystore/KeyGenParameterSpec;",
        &[],
      )?
      .l(),
  )?;

  let kg_cls = map_jni(env.find_class("javax/crypto/KeyGenerator"))?;
  let aes = map_jni(env.new_string("AES"))?;
  let aks = map_jni(env.new_string("AndroidKeyStore"))?;
  let kg = map_jni(
    env
      .call_static_method(
        kg_cls,
        "getInstance",
        "(Ljava/lang/String;Ljava/lang/String;)Ljavax/crypto/KeyGenerator;",
        &[JValue::Object(&aes), JValue::Object(&aks)],
      )?
      .l(),
  )?;

  map_jni(env.call_method(
    &kg,
    "init",
    "(Ljava/security/spec/AlgorithmParameterSpec;)V",
    &[JValue::Object(&spec)],
  ))?;
  map_jni(env.call_method(&kg, "generateKey", "()Ljavax/crypto/SecretKey;", &[]))?;
  Ok(())
}

fn ensure_aes_master_key(env: &mut jni::JNIEnv) -> Result<(), StorageError> {
  let ks = load_android_keystore(env)?;
  let alias = map_jni(env.new_string(MASTER_ALIAS))?;
  let has = map_jni(
    env
      .call_method(
        &ks,
        "containsAlias",
        "(Ljava/lang/String;)Z",
        &[JValue::Object(&alias)],
      )?
      .z(),
  )?;
  if !has {
    generate_aes_master_key(env)?;
  }
  Ok(())
}

fn secret_key_handle(env: &mut jni::JNIEnv) -> Result<JObject, StorageError> {
  ensure_aes_master_key(env)?;
  let ks = load_android_keystore(env)?;
  let alias = map_jni(env.new_string(MASTER_ALIAS))?;
  let entry = map_jni(
    env
      .call_method(
        &ks,
        "getEntry",
        "(Ljava/lang/String;Ljava/security/KeyStore$ProtectionParameter;)Ljava/security/KeyStore$Entry;",
        &[JValue::Object(&alias), JValue::Object(JObject::null())],
      )?
      .l(),
  )?;
  map_jni(
    env
      .call_method(entry, "getSecretKey", "()Ljavax/crypto/SecretKey;", &[])?
      .l(),
  )
}

fn aes_encrypt(env: &mut jni::JNIEnv, key: &JObject, plaintext: &[u8]) -> Result<Vec<u8>, StorageError> {
  let cipher_cls = map_jni(env.find_class("javax/crypto/Cipher"))?;
  let alg = map_jni(env.new_string("AES/GCM/NoPadding"))?;
  let cipher = map_jni(
    env
      .call_static_method(
        cipher_cls,
        "getInstance",
        "(Ljava/lang/String;)Ljavax/crypto/Cipher;",
        &[JValue::Object(&alg)],
      )?
      .l(),
  )?;

  let enc_mode = map_jni(env.get_static_field(&cipher_cls, "ENCRYPT_MODE", "I"))?.i()?;
  map_jni(env.call_method(
    &cipher,
    "init",
    "(ILjava/security/Key;)V",
    &[JValue::Int(enc_mode), JValue::Object(key)],
  ))?;

  let iv_arr = map_jni(env.call_method(&cipher, "getIV", "()[B", &[])?.l())?;
  let iv = map_jni(env.convert_byte_array(jni::objects::JByteArray::from(iv_arr)))?;

  let input = map_jni(env.byte_array_from_slice(plaintext))?;
  let out_arr_obj = map_jni(
    env
      .call_method(
        &cipher,
        "doFinal",
        "([B)[B",
        &[JValue::Object(&input)],
      )?
      .l(),
  )?;
  let ct = map_jni(env.convert_byte_array(jni::objects::JByteArray::from(out_arr_obj)))?;

  let mut buf = Vec::with_capacity(iv.len() + ct.len());
  buf.extend_from_slice(&iv);
  buf.extend_from_slice(&ct);
  Ok(buf)
}

fn aes_decrypt(env: &mut jni::JNIEnv, key: &JObject, blob: &[u8]) -> Result<Vec<u8>, StorageError> {
  if blob.len() <= GCM_IV_LEN {
    return Err(StorageError::Msg("Valor encriptado inválido.".into()));
  }
  let (iv, ct) = blob.split_at(GCM_IV_LEN);

  let cipher_cls = map_jni(env.find_class("javax/crypto/Cipher"))?;
  let alg = map_jni(env.new_string("AES/GCM/NoPadding"))?;
  let cipher = map_jni(
    env
      .call_static_method(
        cipher_cls,
        "getInstance",
        "(Ljava/lang/String;)Ljavax/crypto/Cipher;",
        &[JValue::Object(&alg)],
      )?
      .l(),
  )?;

  let dec_mode = map_jni(env.get_static_field(&cipher_cls, "DECRYPT_MODE", "I"))?.i()?;

  let gcm_spec_cls = map_jni(env.find_class("javax/crypto/spec/GCMParameterSpec"))?;
  let iv_j = map_jni(env.byte_array_from_slice(iv))?;
  let spec = map_jni(env.new_object(
    gcm_spec_cls,
    "(I[B)V",
    &[JValue::Int(GCM_TAG_BITS), JValue::Object(&iv_j)],
  ))?;

  map_jni(env.call_method(
    &cipher,
    "init",
    "(ILjava/security/Key;Ljava/security/spec/AlgorithmParameterSpec;)V",
    &[
      JValue::Int(dec_mode),
      JValue::Object(key),
      JValue::Object(&spec),
    ],
  ))?;

  let ct_j = map_jni(env.byte_array_from_slice(ct))?;
  let pt_obj = map_jni(
    env
      .call_method(
        &cipher,
        "doFinal",
        "([B)[B",
        &[JValue::Object(&ct_j)],
      )?
      .l(),
  )?;
  map_jni(env.convert_byte_array(jni::objects::JByteArray::from(pt_obj)))
}

fn prefs(env: &mut jni::JNIEnv, ctx: &JObject) -> Result<JObject, StorageError> {
  let name = map_jni(env.new_string(PREFS_NAME))?;
  map_jni(
    env
      .call_method(
        ctx,
        "getSharedPreferences",
        "(Ljava/lang/String;I)Landroid/content/SharedPreferences;",
        &[JValue::Object(&name), JValue::Int(0)],
      )?
      .l(),
  )
}

pub fn read_secret(_app: &AppHandle, key: &str) -> Result<Option<String>, StorageError> {
  let key_owned = key.to_string();
  with_android_ctx(move |env, ctx| {
    let sk = secret_key_handle(env)?;
    let p = prefs(env, &ctx)?;
    let jkey = map_jni(env.new_string(&key_owned))?;
    let raw_obj = map_jni(
      env
        .call_method(
          &p,
          "getString",
          "(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;",
          &[JValue::Object(&jkey), JValue::Object(JObject::null())],
        )?
        .l(),
    )?;

    if raw_obj.is_null() {
      return Ok(None);
    }

    let enc_b64: String = map_jni(env.get_string(JString::from(raw_obj)))?.into();
    let blob = B64
      .decode(enc_b64.as_bytes())
      .map_err(|e| StorageError::Msg(format!("base64: {e}")))?;

    let pt = aes_decrypt(env, &sk, &blob)?;
    let s =
      String::from_utf8(pt).map_err(|e| StorageError::Msg(format!("utf8: {e}")))?;
    Ok(Some(s))
  })
}

pub fn write_secret(_app: &AppHandle, key: &str, value: &str) -> Result<(), StorageError> {
  let key_owned = key.to_string();
  let plain = value.as_bytes().to_vec();
  with_android_ctx(move |env, ctx| {
    let sk = secret_key_handle(env)?;
    let blob = aes_encrypt(env, &sk, &plain)?;
    let enc_b64 = B64.encode(blob);

    let p = prefs(env, &ctx)?;
    let mut editor = map_jni(
      env
        .call_method(&p, "edit", "()Landroid/content/SharedPreferences$Editor;", &[])?
        .l(),
    )?;
    let jkey = map_jni(env.new_string(key_owned))?;
    let jval = map_jni(env.new_string(enc_b64))?;
    editor = map_jni(
      env
        .call_method(
          editor,
          "putString",
          "(Ljava/lang/String;Ljava/lang/String;)Landroid/content/SharedPreferences$Editor;",
          &[JValue::Object(&jkey), JValue::Object(&jval)],
        )?
        .l(),
    )?;
    map_jni(env.call_method(editor, "commit", "()Z", &[]))?;
    Ok(())
  })
}

pub fn remove_secret(_app: &AppHandle, key: &str) -> Result<(), StorageError> {
  let key_owned = key.to_string();
  with_android_ctx(move |env, ctx| {
    let p = prefs(env, &ctx)?;
    let mut editor = map_jni(
      env
        .call_method(&p, "edit", "()Landroid/content/SharedPreferences$Editor;", &[])?
        .l(),
    )?;
    let jkey = map_jni(env.new_string(key_owned))?;
    editor = map_jni(
      env
        .call_method(
          editor,
          "remove",
          "(Ljava/lang/String;)Landroid/content/SharedPreferences$Editor;",
          &[JValue::Object(&jkey)],
        )?
        .l(),
    )?;
    map_jni(env.call_method(editor, "commit", "()Z", &[]))?;
    Ok(())
  })
}

pub fn clear_credential_secrets(_app: &AppHandle) -> Result<(), StorageError> {
  with_android_ctx(|env, ctx| {
    let p = prefs(env, &ctx)?;
    let mut editor = map_jni(
      env
        .call_method(&p, "edit", "()Landroid/content/SharedPreferences$Editor;", &[])?
        .l(),
    )?;

    let map = map_jni(env.call_method(&p, "getAll", "()Ljava/util/Map;", &[])?.l())?;
    let key_set = map_jni(env.call_method(&map, "keySet", "()Ljava/util/Set;", &[])?.l())?;
    let arr = map_jni(
      env
        .call_method(&key_set, "toArray", "()[Ljava/lang/Object;", &[])?
        .l(),
    )?;
    let len = map_jni(env.get_array_length(&arr))?;
    for i in 0..len {
      let k_obj = map_jni(env.get_object_array_element(&arr, i))?;
      if k_obj.is_null() {
        continue;
      }
      let k: String = map_jni(env.get_string(JString::from(k_obj)))?.into();
      if k.starts_with(VEYON_CREDENTIAL_PREFIX) {
        let k_js = map_jni(env.new_string(k))?;
        editor = map_jni(
          env
            .call_method(
              editor,
              "remove",
              "(Ljava/lang/String;)Landroid/content/SharedPreferences$Editor;",
              &[JValue::Object(&k_js)],
            )?
            .l(),
        )?;
      }
    }
    map_jni(env.call_method(editor, "commit", "()Z", &[]))?;
    Ok(())
  })
}
