#include "imgui.h"
#include <cmath>
#include <cassert>
#include "VISE-1.2.2/core/src/thermal.inl"
int main(){
 ImGui::CreateContext();
 auto& io=ImGui::GetIO(); io.IniFilename=nullptr; io.DisplaySize={1920,1080};
 unsigned char* pixels; int w,h; io.Fonts->GetTexDataAsRGBA32(&pixels,&w,&h);
 ImGui::NewFrame();
 auto dl=ImGui::GetForegroundDrawList();
 assert(!thermal_line(dl,1,2,3,4,1,1,1,1,2));
 for(int i=0;i<360;i++){
  float r=i%2?.955f:.045f;
  float x=100+10*std::cos(float(i)),y=100+10*std::sin(float(i));
  assert(thermal_line(dl,100,100,x,y,r,r+.00002f,r+(i%3?.00008f:.00004f),.66f,2));
  auto v=dl->VtxBuffer.Data+4*i;
  const float center=i%3?-132.f:-128.f;
  assert(v->uv.x==center-1 && v[1].uv.x==center+1);
  assert(std::abs(float((v->col>>8)&65535)/256.f-4.42f)<.003f);
  assert(std::abs(v->pos.x+v[2].pos.x-100-x)<.001f);
 }
 assert(dl->VtxBuffer.Size==1440 && dl->IdxBuffer.Size==2160);
 ImGui::EndFrame(); ImGui::DestroyContext();
}
