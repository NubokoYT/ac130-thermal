#include <windows.h>
#include <d3dcompiler.h>
#include <cstdio>
int wmain(int argc, wchar_t** argv) {
    if (argc != 3) return 2;
    ID3DBlob *code=nullptr, *errors=nullptr;
    HRESULT hr=D3DCompileFromFile(argv[1],nullptr,nullptr,"main","ps_5_0",0,0,&code,&errors);
    if (errors) {
        std::fwrite(errors->GetBufferPointer(),1,errors->GetBufferSize(),stderr);
        errors->Release();
    }
    if (FAILED(hr)) return 1;
    hr=D3DWriteBlobToFile(code,argv[2],TRUE);
    code->Release();
    return FAILED(hr)?1:0;
}
