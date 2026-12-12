//go:build js && wasm

package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"syscall/js"

	_ "github.com/sivchari/kumo/internal/registry"
	"github.com/sivchari/kumo/internal/server"
)

func main() {
	cfg := server.DefaultConfig()
	cfg.LogLevel = 100
	handler := server.New(cfg).Handler()
	js.Global().Set("dispatch", js.FuncOf(func(_ js.Value, args []js.Value) any {
		// Return control to JS so handlers can wait on timers or other requests.
		go serve(handler, args[0], args[1])
		return nil
	}))
	select {}
}

func serve(handler http.Handler, input, reply js.Value) {
	defer func() {
		if err := recover(); err != nil {
			reply.Invoke(map[string]any{"error": fmt.Sprint(err)})
		}
	}()
	body := input.Get("body")
	data := make([]byte, body.Length())
	js.CopyBytesToGo(data, body)
	req := httptest.NewRequest(input.Get("method").String(), input.Get("path").String(), bytes.NewReader(data))
	req.Host = input.Get("host").String()
	headers := input.Get("headers")
	for i := 0; i < headers.Length(); i += 2 {
		req.Header.Add(headers.Index(i).String(), headers.Index(i+1).String())
	}
	req.Header.Del("Host")
	req.Header.Del("Transfer-Encoding")
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, req)
	out := js.Global().Get("Uint8Array").New(recorder.Body.Len())
	js.CopyBytesToJS(out, recorder.Body.Bytes())
	h, err := json.Marshal(recorder.Result().Header)
	if err != nil {
		panic(err)
	}
	reply.Invoke(map[string]any{"status": recorder.Code, "headers": string(h), "body": out})
}
